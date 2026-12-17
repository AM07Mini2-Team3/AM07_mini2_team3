import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const spinnerVariants = cva(
  'inline-block flex-none animate-spin rounded-full border-primary-soft border-t-primary',
  {
    variants: {
      size: {
        sm: 'size-4 border-2',
        md: 'size-6 border-3',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

/**
 * 짧은 처리 중 표시. 목록·카드 로딩에는 Skeleton을 사용합니다.
 *
 * @param {object} props
 * @param {'sm' | 'md'} [props.size='md'] sm 16px · md 24px
 * @param {string} [props.label='불러오는 중'] 스크린리더용 문구
 *
 * 사용 예: <Spinner size="sm" />
 */
export default function Spinner({ size, label = '불러오는 중', className }) {
  return <span role="status" aria-label={label} className={cn(spinnerVariants({ size }), className)} />;
}
