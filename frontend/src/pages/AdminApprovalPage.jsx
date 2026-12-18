import { useCallback, useEffect, useRef, useState } from 'react';
import Card from '../components/atoms/Card.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import SegmentedControl from '../components/molecules/SegmentedControl.jsx';
import AdminLeaveList from '../components/organisms/admin/AdminLeaveList.jsx';
import AdminSupplyList from '../components/organisms/admin/AdminSupplyList.jsx';
import DecisionDialog from '../components/organisms/admin/DecisionDialog.jsx';
import LeaveCalendar from '../components/organisms/common/LeaveCalendar.jsx';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { useCalendarMonth } from '../hooks/useCalendarMonth.js';
import { useSortedList } from '../hooks/useSortedList.js';
import {
  approveLeave,
  approveSupply,
  getAdminCalendarLeaves,
  getAllAdminLeaveRequests,
  getAllAdminSupplyRequests,
  rejectLeave,
  rejectSupply,
} from '../services/adminRequestService.js';
import { ADMIN_COUNT_KEY, refreshPendingCounts, usePendingCounts } from '../store/pendingCountStore.js';
import {
  describeLeave,
  describeSupply,
  LEAVE_SORTS,
  leaveApprovalNote,
  summarizeLeave,
  summarizeSupply,
  SUPPLY_SORTS,
} from '../utils/adminRequests.js';
import { maxOthersOnSameDay } from '../utils/leaveCalendar.js';
import { LEAVE_OVERLAP_CODE } from '../utils/leaveValidation.js';

const KIND = {
  leaves: { label: '휴가', describe: describeLeave, summarize: summarizeLeave, approve: approveLeave, reject: rejectLeave },
  supplies: { label: '비품', describe: describeSupply, summarize: summarizeSupply, approve: approveSupply, reject: rejectSupply },
};

/*
 * 승인 관리 (/admin/approvals, 관리자만)
 * 휴가 탭: 위에 월간 휴가 캘린더(승인 + 대기), 아래 승인 목록. 목록 행을 고르면 캘린더에서 그 기간을 강조합니다.
 * 비품 탭: 승인 목록만.
 * 목록은 신청일 최신순·오래된순(휴가는 휴가일 가까운순도)으로 정렬할 수 있습니다.
 * 승인·반려는 확인 창을 거치며, 처리 뒤 목록·캘린더·메뉴 대기 건수를 다시 받습니다.
 */
export default function AdminApprovalPage() {
  const [kind, setKind] = useState('leaves');
  const leaveList = useSortedList(getAllAdminLeaveRequests, { sorts: LEAVE_SORTS, initialStatus: REQUEST_STATUS.PENDING });
  const supplyList = useSortedList(getAllAdminSupplyRequests, { sorts: SUPPLY_SORTS, initialStatus: REQUEST_STATUS.PENDING });
  const list = kind === 'leaves' ? leaveList : supplyList;
  const counts = usePendingCounts();

  const [notice, setNotice] = useState({ message: '', tone: 'info' });
  const clearNotice = () => setNotice({ message: '', tone: 'info' });
  const [target, setTarget] = useState(null); // 확인 창 대상 { action, kind, row }
  const [processing, setProcessing] = useState(false);
  const [reasonError, setReasonError] = useState('');
  const listRef = useRef(null);
  const [focusListTick, setFocusListTick] = useState(0);

  // 처리한 행은 목록에서 빠져 포커스를 돌려줄 버튼이 사라지므로, 목록 카드로 옮겨 결과 안내부터 이어서 읽게 함
  // (자식 ConfirmDialog의 effect가 창을 닫으며 포커스를 되돌린 뒤에 실행되도록 effect에서 처리)
  useEffect(() => {
    if (focusListTick) listRef.current?.focus();
  }, [focusListTick]);

  // 캘린더: 승인 + 대기 휴가 전체
  const calendarMonth = useCalendarMonth();
  const [calendarVersion, setCalendarVersion] = useState(0);
  const [calendar, setCalendar] = useState({ version: -1, leaves: [], error: null });
  const [highlightId, setHighlightId] = useState(null);
  const calendarLoading = calendar.version !== calendarVersion;

  useEffect(() => {
    let alive = true;
    getAdminCalendarLeaves().then((result) => {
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

  const reloadCalendar = useCallback(() => setCalendarVersion((v) => v + 1), []);

  const openDialog = (action) => (row) => {
    setReasonError('');
    setTarget({ action, kind, row });
  };

  async function handleConfirm(rejectReason) {
    const { action, kind: targetKind, row } = target;
    const config = KIND[targetKind];
    setProcessing(true);
    const result = action === 'approve' ? await config.approve(row.id) : await config.reject(row.id, rejectReason);
    setProcessing(false);

    // 반려 사유를 서버가 거부하면 창을 열어 둔 채 칸에 오류 표시
    if (!result.ok && result.fieldErrors?.rejectReason) {
      setReasonError(result.fieldErrors.rejectReason);
      return;
    }

    setTarget(null);
    setFocusListTick((n) => n + 1);
    const done = action === 'approve' ? '승인' : '반려';
    let failMessage = result.message; // 다른 관리자가 먼저 처리한 경우 등
    if (result.code === LEAVE_OVERLAP_CODE) {
      // 서버 문구("기존 휴가 신청과 기간이 겹칩니다.")만으로는 관리자가 다음에 할 일을 알기 어려워 풀어서 안내
      failMessage = `${config.describe(row)} 신청은 ${row.employeeName} 님의 이미 승인된 휴가와 기간이 겹쳐 승인할 수 없어요. 캘린더에서 확인한 뒤 반려해 주세요.`;
    }
    setNotice(
      result.ok
        ? { message: `${config.describe(row)} 신청을 ${done}했어요.`, tone: 'info' }
        : { message: failMessage, tone: 'error' },
    );
    // 성공·실패 모두 최신 상태로 맞춤
    (targetKind === 'leaves' ? leaveList : supplyList).reload();
    if (targetKind === 'leaves') reloadCalendar();
    refreshPendingCounts();
  }

  const listProps = {
    items: list.items,
    loading: list.loading,
    error: list.error,
    status: list.status,
    onStatusChange: (status) => {
      clearNotice();
      list.setStatus(status);
    },
    sortOptions: kind === 'leaves' ? LEAVE_SORTS : SUPPLY_SORTS,
    sort: list.sort,
    onSortChange: list.setSort,
    page: list.page,
    totalPages: list.totalPages,
    onPageChange: list.setPage,
    onRetry: list.reload,
    onApprove: openDialog('approve'),
    onReject: openDialog('reject'),
    busy: processing,
    message: notice.message,
    messageTone: notice.tone,
  };

  const tabOptions = Object.entries(KIND).map(([value, { label }]) => {
    const count = counts[value === 'leaves' ? ADMIN_COUNT_KEY.LEAVES : ADMIN_COUNT_KEY.SUPPLIES];
    return { value, label: count > 0 ? `${label} · 대기 ${count}` : label };
  });

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="승인 관리"
        description="직원들의 휴가·비품 신청을 확인하고 승인하거나 반려합니다."
        action={
          <SegmentedControl
            label="신청 종류"
            hideLabel
            name="approval-kind"
            options={tabOptions}
            value={kind}
            onChange={(value) => {
              setKind(value);
              clearNotice();
              setHighlightId(null);
            }}
            className="w-full sm:w-72"
          />
        }
      />

      {kind === 'leaves' && (
        <LeaveCalendar
          year={calendarMonth.year}
          month={calendarMonth.month}
          leaves={calendar.leaves}
          highlightId={highlightId}
          loading={calendarLoading}
          error={calendarLoading ? null : calendar.error}
          onRetry={reloadCalendar}
          onMove={calendarMonth.move}
          onToday={calendarMonth.goToday}
        />
      )}

      <Card ref={listRef} tabIndex={-1} aria-label={`${KIND[kind].label} 신청 목록`} className="outline-none">
        {kind === 'leaves' ? (
          <AdminLeaveList
            {...listProps}
            overlapOf={(leave) => maxOthersOnSameDay(leave, calendar.leaves)}
            highlightId={highlightId}
            onHighlight={setHighlightId}
          />
        ) : (
          <AdminSupplyList {...listProps} />
        )}
      </Card>

      <DecisionDialog
        target={
          target && {
            action: target.action,
            kindLabel: KIND[target.kind].label,
            row: target.row,
            summary: KIND[target.kind].summarize(target.row),
            note: target.kind === 'leaves' ? leaveApprovalNote(target.row) : undefined,
          }
        }
        loading={processing}
        reasonError={reasonError}
        onConfirm={handleConfirm}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
