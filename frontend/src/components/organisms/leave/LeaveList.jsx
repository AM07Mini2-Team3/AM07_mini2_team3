import { LEAVE_TYPE_LABEL } from '../../../constants/leaveType.js';
import { REQUEST_STATUS, REQUEST_STATUS_LABEL } from '../../../constants/requestStatus.js';
import { formatDate, formatDays, formatPeriod } from '../../../utils/dateFormat.js';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import FilterChips from '../../molecules/FilterChips.jsx';
import Pagination from '../../molecules/Pagination.jsx';
import StatusBadge from '../../molecules/StatusBadge.jsx';
import DataTable from '../common/DataTable.jsx';

const STATUS_FILTERS = [
  { value: '', label: '전체' },
  ...Object.values(REQUEST_STATUS).map((status) => ({ value: status, label: REQUEST_STATUS_LABEL[status] })),
];

/**
 * 내 휴가 신청 목록 (상태 필터 + 표 + 페이지 이동 + 대기 신청 취소)
 * 데이터와 동작은 페이지가 props로 넘깁니다. (usePagedList 결과를 그대로 전달)
 *
 * @param {object} props
 * @param {object[]} props.items LeaveResponse 목록
 * @param {boolean} props.loading
 * @param {import('../../../types.js').ApiFailure | null} props.error 목록 불러오기 실패
 * @param {string} props.status '' = 전체
 * @param {(status: string) => void} props.onStatusChange
 * @param {number} props.page 0부터
 * @param {number} props.totalPages
 * @param {(page: number) => void} props.onPageChange
 * @param {() => void} props.onRetry
 * @param {(leave: object) => void} props.onCancel 취소 버튼 (확인·API 호출은 페이지가 함)
 * @param {number | null} [props.cancelingId] 취소 처리 중인 신청 id
 * @param {string} [props.message] 취소 결과 등 목록 위 안내 (오류면 messageTone="error")
 * @param {'error' | 'info'} [props.messageTone='info']
 */
export default function LeaveList({
  items,
  loading,
  error,
  status,
  onStatusChange,
  page,
  totalPages,
  onPageChange,
  onRetry,
  onCancel,
  cancelingId = null,
  message = '',
  messageTone = 'info',
}) {
  const columns = [
    {
      key: 'period', header: '기간', rowHeader: true,
      render: (leave) => (
        <span className="flex flex-col gap-0.5">
          <span className="whitespace-nowrap">{formatPeriod(leave.startDate, leave.endDate)}</span>
          <span className="text-caption font-normal text-fg-muted">{formatDays(leave.days)}</span>
        </span>
      ),
    },
    {
      key: 'type', header: '유형',
      render: (leave) => <Badge tone={leave.type === 'SICK' ? 'neutral' : 'primary'}>{LEAVE_TYPE_LABEL[leave.type] ?? leave.type}</Badge>,
    },
    {
      key: 'reason', header: '사유',
      // 최소 너비가 없으면 표가 좁을 때 한두 글자씩 줄바꿈됨 → 좁은 화면에서는 표가 가로로 스크롤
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
    { key: 'createdAt', header: '신청일', render: (leave) => <span className="whitespace-nowrap text-fg-muted">{formatDate(leave.createdAt)}</span> },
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
    <div className="flex flex-col gap-4">
      <FilterChips label="신청 상태" options={STATUS_FILTERS} value={status} onChange={onStatusChange} disabled={loading} />

      {messageTone === 'error' ? (
        <ErrorMessage message={message} />
      ) : (
        <p role="status" className={message ? 'text-label text-fg-muted' : 'sr-only'}>{message}</p>
      )}

      {error ? (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={error.message} className="w-full" />
          <Button variant="ghost" size="sm" onClick={onRetry}>다시 시도</Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          emptyTitle={status ? `${REQUEST_STATUS_LABEL[status]} 상태의 신청이 없어요` : '아직 신청한 휴가가 없어요'}
          emptyDescription={status ? undefined : '휴가를 신청하면 이곳에서 처리 상태를 확인할 수 있어요.'}
        />
      )}

      <Pagination page={page} totalPages={totalPages} onChange={onPageChange} disabled={loading} />
    </div>
  );
}
