import { useEffect, useState } from 'react';
import Card from '../components/atoms/Card.jsx';
import CardHeader from '../components/molecules/CardHeader.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import LeaveForm from '../components/organisms/leave/LeaveForm.jsx';
import LeaveList from '../components/organisms/leave/LeaveList.jsx';
import { LEAVE_TYPE_LABEL } from '../constants/leaveType.js';
import { usePagedList } from '../hooks/usePagedList.js';
import { cancelLeaveRequest, getLeaveBalance, getMyLeaveRequests, requestLeave } from '../services/leaveRequestService.js';
import { refreshPendingCounts } from '../store/pendingCountStore.js';
import { formatPeriod } from '../utils/dateFormat.js';

/*
 * 휴가 신청 (/leaves): 신청 폼 + 내 신청 목록
 * 잔여 휴가는 승인될 때 차감되므로(서버 규칙) 신청·취소 뒤에 다시 불러오지 않습니다.
 */
export default function LeavePage() {
  const list = usePagedList(getMyLeaveRequests);
  const [balance, setBalance] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);
  const [notice, setNotice] = useState({ message: '', tone: 'info' });

  useEffect(() => {
    let alive = true;
    getLeaveBalance().then((result) => {
      if (alive && result.ok) setBalance(result.data);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function handleSubmit(body) {
    const result = await requestLeave(body);
    if (result.ok) {
      setNotice({ message: '', tone: 'info' });
      list.resetToFirst();
      refreshPendingCounts();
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
    list.reload(); // 실패(이미 처리됨 등)해도 최신 상태로 맞춤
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
          <LeaveForm remaining={balance ? Number(balance.remainingLeave) : null} onSubmit={handleSubmit} />
        </Card>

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
    </div>
  );
}
