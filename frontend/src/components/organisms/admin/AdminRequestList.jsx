import { REQUEST_STATUS, REQUEST_STATUS_LABEL } from '../../../constants/requestStatus.js';
import { formatDate } from '../../../utils/dateFormat.js';
import Avatar from '../../atoms/Avatar.jsx';
import Button from '../../atoms/Button.jsx';
import ExpandableText from '../../molecules/ExpandableText.jsx';
import StatusBadge from '../../molecules/StatusBadge.jsx';
import RequestList from '../common/RequestList.jsx';

// 서버가 상태 하나씩만 조회하므로 '전체' 없음
const ADMIN_STATUS_FILTERS = [REQUEST_STATUS.PENDING, REQUEST_STATUS.APPROVED, REQUEST_STATUS.REJECTED].map((status) => ({
  value: status,
  label: status === REQUEST_STATUS.PENDING ? '대기' : REQUEST_STATUS_LABEL[status],
}));

/**
 * 관리자 승인 목록 공통 틀: 신청자 · (종류별 열) · 사유 · 신청일 · 승인/반려 버튼 또는 처리 결과
 * 휴가·비품 목록이 가운데 열(detailColumns)만 다르게 넘겨 씁니다. 표·필터·페이지는 RequestList를 그대로 씁니다.
 *
 * @param {object} props RequestList의 목록 props(items, loading, error, status, onStatusChange, page, totalPages, onPageChange, onRetry, message, messageTone, getRowProps)
 * @param {object[]} props.detailColumns 신청자와 사유 사이에 들어갈 열 (휴가: 기간·유형, 비품: 품목·수량)
 * @param {(row: object) => string} props.describe 버튼을 스크린 리더로 읽을 때 붙일 신청 설명 (예: '김민수 연차 12.22')
 * @param {(row: object) => void} props.onApprove
 * @param {(row: object) => void} props.onReject
 * @param {boolean} [props.busy=false] 처리 중이면 모든 승인·반려 버튼 잠금
 * @param {string} props.emptyTitle
 */
export default function AdminRequestList({ detailColumns, describe, onApprove, onReject, busy = false, ...listProps }) {
  const pending = listProps.status === REQUEST_STATUS.PENDING;

  const columns = [
    {
      key: 'applicant', header: '신청자', rowHeader: true,
      render: (row) => (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <Avatar size="sm">{row.employeeName?.[0] ?? '?'}</Avatar>
          {row.employeeName}
        </span>
      ),
    },
    ...detailColumns,
    {
      key: 'reason', header: '사유',
      render: (row) => <ExpandableText label={`${row.employeeName} 신청 사유`} className="min-w-40 max-w-80">{row.reason}</ExpandableText>,
    },
    { key: 'createdAt', header: '신청일', render: (row) => <span className="whitespace-nowrap text-fg-muted">{formatDate(row.createdAt)}</span> },
    pending
      ? {
          key: 'decision', header: <span className="sr-only">승인 또는 반려</span>, align: 'right',
          render: (row) => (
            <span className="inline-flex gap-1.5">
              <Button variant="secondary" size="sm" disabled={busy} aria-label={`${describe(row)} 승인`} onClick={() => onApprove(row)}>승인</Button>
              <Button variant="danger" size="sm" disabled={busy} aria-label={`${describe(row)} 반려`} onClick={() => onReject(row)}>반려</Button>
            </span>
          ),
        }
      : {
          key: 'result', header: '처리 결과',
          render: (row) => (
            <StatusBadge status={row.status} reason={row.status === REQUEST_STATUS.REJECTED && row.rejectReason ? `반려 사유: ${row.rejectReason}` : undefined} />
          ),
        },
  ];

  return <RequestList {...listProps} columns={columns} statusOptions={ADMIN_STATUS_FILTERS} />;
}
