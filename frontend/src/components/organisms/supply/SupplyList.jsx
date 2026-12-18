import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import { formatDate } from '../../../utils/dateFormat.js';
import Button from '../../atoms/Button.jsx';
import StatusBadge from '../../molecules/StatusBadge.jsx';
import RequestList from '../common/RequestList.jsx';

/**
 * 내 비품 신청 목록: 비품용 열을 정해 RequestList(상태 필터 + 표 + 페이지 이동)에 넘깁니다.
 *
 * @param {object} props RequestList의 목록 props(items, loading, error, status, onStatusChange, page, totalPages, onPageChange, onRetry, message, messageTone)
 * @param {(supply: object) => void} props.onCancel 취소 버튼 (확인·API 호출은 페이지가 함)
 * @param {number | null} [props.cancelingId] 취소 처리 중인 신청 id
 */
export default function SupplyList({ onCancel, cancelingId = null, ...listProps }) {
  const columns = [
    {
      key: 'item', header: '품목', rowHeader: true,
      render: (supply) => <span className="block min-w-20 break-words @2xl:min-w-28">{supply.itemName}</span>,
    },
    { key: 'quantity', header: '수량', align: 'right', render: (supply) => <span className="whitespace-nowrap">{supply.quantity}개</span> },
    {
      key: 'reason', header: '사유', hideBelow: '2xl',
      // 최소 너비가 없으면 표가 좁을 때 한두 글자씩 줄바꿈됨 → 좁은 화면에서는 표가 가로로 스크롤
      // 표 자리가 좁으면 상태·취소 버튼이 가려지지 않게 숨김
      render: (supply) => <span className="line-clamp-2 block min-w-32 text-fg-secondary">{supply.reason || '-'}</span>,
    },
    {
      key: 'status', header: '상태',
      render: (supply) => (
        <StatusBadge
          status={supply.status}
          reason={supply.status === REQUEST_STATUS.REJECTED && supply.rejectReason ? `반려 사유: ${supply.rejectReason}` : undefined}
        />
      ),
    },
    { key: 'createdAt', header: '신청일', hideBelow: '2xl', render: (supply) => <span className="whitespace-nowrap text-fg-muted">{formatDate(supply.createdAt)}</span> },
    {
      key: 'action', header: <span className="sr-only">취소</span>, align: 'right',
      render: (supply) =>
        supply.status === REQUEST_STATUS.PENDING && (
          <Button
            variant="danger"
            size="sm"
            loading={cancelingId === supply.id}
            disabled={cancelingId != null}
            aria-label={`${supply.itemName} ${supply.quantity}개 신청 취소`}
            onClick={() => onCancel(supply)}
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
      emptyTitle="아직 신청한 비품이 없어요"
      emptyDescription="비품을 신청하면 이곳에서 처리 상태를 확인할 수 있어요."
    />
  );
}
