import { useCallback, useEffect, useState } from 'react';
import Card from '../components/atoms/Card.jsx';
import CardHeader from '../components/molecules/CardHeader.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import LeaveCalendar from '../components/organisms/common/LeaveCalendar.jsx';
import LeaveForm from '../components/organisms/leave/LeaveForm.jsx';
import LeaveList from '../components/organisms/leave/LeaveList.jsx';
import { LEAVE_TYPE_LABEL } from '../constants/leaveType.js';
import { useCalendarMonth } from '../hooks/useCalendarMonth.js';
import { usePagedList } from '../hooks/usePagedList.js';
import {
  cancelLeaveRequest,
  getLeaveBalance,
  getMyCalendarLeaves,
  getMyLeaveRequests,
  requestLeave,
} from '../services/leaveRequestService.js';
import { refreshPendingCounts } from '../store/pendingCountStore.js';
import { formatPeriod } from '../utils/dateFormat.js';
import { LEAVE_OVERLAP_CODE, LEAVE_OVERLAP_MESSAGE, leavePeriodField } from '../utils/leaveValidation.js';

/*
 * 휴가 신청 (/leaves): 신청 폼 + 내 휴가 캘린더 + 내 신청 목록
 * 캘린더에는 내 승인·대기 휴가만 보이고(다른 직원 일정은 보이지 않음), 폼에서 고른 기간을 미리 칠해 겹치는지 확인할 수 있습니다.
 * 같은 휴가 목록을 폼에도 넘겨, 겹치는 기간이면 바로 안내하고 신청을 막습니다.
 * 화면 목록이 오래돼 서버가 겹침(409)으로 막으면 기간 칸에 안내하고 캘린더를 다시 불러와, 어떤 휴가와 겹치는지 보여 줍니다.
 * 목록을 다시 불러오는 중이거나 실패했으면 넘기지 않아(null) 취소한 휴가 같은 오래된 데이터로 막지 않고,
 * 다시 불러오는 동안에는 신청 버튼을 잠시 막아 방금 낸 신청과 같은 기간을 또 내지 않게 합니다.
 * 잔여 휴가는 승인될 때 차감되므로(서버 규칙) 신청·취소 뒤에 다시 불러오지 않습니다.
 */
export default function LeavePage() {
  const list = usePagedList(getMyLeaveRequests);
  const [balance, setBalance] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);
  const [notice, setNotice] = useState({ message: '', tone: 'info' });

  const calendarMonth = useCalendarMonth();
  const [calendarVersion, setCalendarVersion] = useState(0);
  const [calendar, setCalendar] = useState({ version: -1, leaves: [], error: null });
  const [period, setPeriod] = useState({ startDate: '', endDate: '' });
  const calendarLoading = calendar.version !== calendarVersion;
  const reloadCalendar = useCallback(() => setCalendarVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    getLeaveBalance().then((result) => {
      if (alive && result.ok) setBalance(result.data);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    getMyCalendarLeaves().then((result) => {
      if (!alive) return;
      setCalendar((previous) =>
        result.ok
          ? { version: calendarVersion, leaves: result.data, error: null }
          : { version: calendarVersion, leaves: previous.leaves, error: result },
      );
    });
    return () => {
      alive = false;
    };
  }, [calendarVersion]);

  function handlePeriodChange(next) {
    // 시작일을 새로 고르면 그 달로 이동해 겹치는 일정을 바로 보이게 함
    if (next.startDate && next.startDate !== period.startDate) calendarMonth.goTo(next.startDate);
    setPeriod(next);
  }

  async function handleSubmit(body) {
    const result = await requestLeave(body);
    if (result.ok) {
      setNotice({ message: '', tone: 'info' });
      list.resetToFirst();
      reloadCalendar();
      refreshPendingCounts();
    }
    if (result.code === LEAVE_OVERLAP_CODE) {
      // 다른 탭에서 낸 신청 등 화면에 없던 휴가와 겹침 → 목록을 새로 받아 폼의 겹침 안내가 그 휴가를 짚게 함
      reloadCalendar();
      return { ...result, message: '', fieldErrors: { [leavePeriodField(body.type)]: LEAVE_OVERLAP_MESSAGE } };
    }
    return result;
  }

  async function handleCancel(leave) {
    const label = `${formatPeriod(leave.startDate, leave.endDate)} ${LEAVE_TYPE_LABEL[leave.type] ?? ''}`;
    if (!window.confirm(`${label} 신청을 취소할까요?`)) return;

    setCancelingId(leave.id);
    const result = await cancelLeaveRequest(leave.id);
    setCancelingId(null);
    setNotice(result.ok ? { message: `${label} 신청을 취소했어요.`, tone: 'info' } : { message: result.message, tone: 'error' });
    // 실패(이미 처리됨 등)해도 최신 상태로 맞춤
    list.reload();
    reloadCalendar();
    refreshPendingCounts();
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="휴가 신청" description="휴가를 신청하고 처리 상태를 확인합니다. 승인 전에는 직접 취소할 수 있어요." />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card aria-labelledby="leave-form-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="leave-form-title" className="text-section-title font-semibold">새 신청</h2>
            {balance && (
              <span className="text-label text-fg-muted">
                잔여 <strong className="font-semibold text-primary-strong">{Number(balance.remainingLeave)}일</strong> / 총 {Number(balance.totalLeave)}일
              </span>
            )}
          </div>
          <LeaveForm
            remaining={balance ? Number(balance.remainingLeave) : null}
            existingLeaves={calendarLoading || calendar.error ? null : calendar.leaves}
            checkingLeaves={calendarLoading}
            onSubmit={handleSubmit}
            onPeriodChange={handlePeriodChange}
          />
        </Card>

        <LeaveCalendar
          title="내 휴가 일정"
          showName={false}
          showBusy={false}
          selection={period.startDate && period.endDate ? period : null}
          year={calendarMonth.year}
          month={calendarMonth.month}
          leaves={calendar.leaves}
          loading={calendarLoading}
          error={calendarLoading ? null : calendar.error}
          onRetry={reloadCalendar}
          onMove={calendarMonth.move}
          onToday={calendarMonth.goToday}
        />
      </div>

      <Card aria-label="내 휴가 신청 목록">
        <CardHeader icon="list" title="내 신청 목록" />
        <LeaveList
          items={list.items}
          loading={list.loading}
          error={list.error}
          status={list.status}
          onStatusChange={(status) => {
            setNotice({ message: '', tone: 'info' });
            list.setStatus(status);
          }}
          page={list.page}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          onRetry={list.reload}
          onCancel={handleCancel}
          cancelingId={cancelingId}
          message={notice.message}
          messageTone={notice.tone}
        />
      </Card>
    </div>
  );
}
