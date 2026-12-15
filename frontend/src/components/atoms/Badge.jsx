import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const badgeVariants = cva('inline-flex items-center whitespace-nowrap rounded-tag px-2 py-[3px] text-caption', {
  variants: {
    tone: {
      primary: 'bg-primary-soft text-primary-strong',
      neutral: 'bg-canceled-soft text-canceled',
    },
  },
  defaultVariants: { tone: 'primary' },
});

/**
 * 종류를 나타내는 작은 라벨 (연차, 반차, 비품, 고정 등)
 * 처리 상태(승인/반려 등)는 molecules/StatusBadge를 사용합니다.
 *
 * @param {object} props
 * @param {'primary' | 'neutral'} [props.tone='primary']
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 *
 * 사용 예: <Badge tone="neutral">비품</Badge>
 */
export default function Badge({ tone, className, children, ...rest }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...rest}>
      {children}
    </span>
  );
}
