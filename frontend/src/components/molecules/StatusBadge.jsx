import { cva } from 'class-variance-authority';
import { REQUEST_STATUS_LABEL } from '../../constants/requestStatus.js';
import { cn } from '../../utils/cn.js';

const statusVariants = cva(
  'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-[3px] text-caption font-semibold',
  {
    variants: {
      status: {
        PENDING: 'bg-pending-soft text-pending',
        APPROVED: 'bg-approved-soft text-approved',
        REJECTED: 'bg-rejected-soft text-rejected',
        CANCELED: 'bg-canceled-soft text-canceled',
      },
    },
    defaultVariants: { status: 'CANCELED' },
  },
);

/**
 * 신청 상태 배지
 *
 * @param {object} props
 * @param {import('../../constants/requestStatus.js').RequestStatus} props.status
 * @param {string} [props.reason] 반려 사유 (배지 아래에 표시)
 * @param {string} [props.className]
 *
 * 사용 예: <StatusBadge status={REQUEST_STATUS.REJECTED} reason={row.rejectReason} />
 */
export default function StatusBadge({ status, reason, className }) {
  const badge = <span className={statusVariants({ status })}>{REQUEST_STATUS_LABEL[status] ?? status}</span>;

  if (!reason) {
    return <span className={className}>{badge}</span>;
  }

  return (
    <span className={cn('inline-flex flex-col items-start gap-1', className)}>
      {badge}
      <span className="text-caption text-fg-muted">{reason}</span>
    </span>
  );
}
