import { LEAVE_TYPE_LABEL } from '../../../constants/leaveType.js';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import { formatDate, formatDays, formatPeriod } from '../../../utils/dateFormat.js';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import StatusBadge from '../../molecules/StatusBadge.jsx';
import RequestList from '../common/RequestList.jsx';

/**
 * 내 휴가 신청 목록: 휴가용 열을 정해 RequestList(상태 필터 + 표 + 페이지 이동)에 넘깁니다.
 *
 * @param {object} props RequestList의 목록 props(items, loading, error, status, onStatusChange, page, totalPages, onPageChange, onRetry, message, messageTone)
 * @param {(leave: object) => void} props.onCancel 취소 버튼 (확인·API 호출은 페이지가 함)
 * @param {number | null} [props.cancelingId] 취소 처리 중인 신청 id
 */
export default function LeaveList({ onCancel, cancelingId = null, ...listProps }) {
  const columns = [
    {
      key: 'period', header: '기간', rowHeader: true,
      render: (leave) => (
        <span className="flex flex-col gap-0.5">
          <span className="@xl:whitespace-nowrap">{formatPeriod(leave.startDate, leave.endDate)}</span>
          <span className="text-caption font-normal text-fg-muted">{formatDays(leave.days)}</span>
        </span>
      ),
    },
    {
      key: 'type', header: '유형',
      render: (leave) => <Badge tone={leave.type === 'SICK' ? 'neutral' : 'primary'}>{LEAVE_TYPE_LABEL[leave.type] ?? leave.type}</Badge>,
    },
    {
      key: 'reason', header: '사유', hideBelow: '2xl',
      // 최소 너비가 없으면 표가 좁을 때 한두 글자씩 줄바꿈됨 → 좁은 화면에서는 표가 가로로 스크롤
      // 표 자리가 좁으면 상태·취소 버튼이 가려지지 않게 숨김
      render: (leave) => <span className="line-clamp-2 block min-w-32 text-fg-secondary">{leave.reason || '-'}</span>,
    },
    {
      key: 'status', header: '상태',
      render: (leave) => (
        <StatusBadge
          status={leave.status}
          reason={leave.status === REQUEST_STATUS.REJECTED && leave.rejectReason ? `반려 사유: ${leave.rejectReason}` : undefined}
        />
      ),
    },
    { key: 'createdAt', header: '신청일', hideBelow: '2xl', render: (leave) => <span className="whitespace-nowrap text-fg-muted">{formatDate(leave.createdAt)}</span> },
    {
      key: 'action', header: <span className="sr-only">취소</span>, align: 'right',
      render: (leave) =>
        leave.status === REQUEST_STATUS.PENDING && (
          <Button
            variant="danger"
            size="sm"
            loading={cancelingId === leave.id}
            disabled={cancelingId != null}
            aria-label={`${formatPeriod(leave.startDate, leave.endDate)} ${LEAVE_TYPE_LABEL[leave.type] ?? ''} 신청 취소`}
            onClick={() => onCancel(leave)}
          >
            취소
          </Button>
        ),
    },
  ];

  return (
    <RequestList
      {...listProps}
      columns={columns}
      emptyTitle="아직 신청한 휴가가 없어요"
      emptyDescription="휴가를 신청하면 이곳에서 처리 상태를 확인할 수 있어요."
    />
  );
}
