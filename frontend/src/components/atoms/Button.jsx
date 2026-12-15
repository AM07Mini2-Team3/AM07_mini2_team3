import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap border border-transparent font-semibold',
    'cursor-pointer transition-[background-color,border-color,transform] duration-150 ease-out',
    'active:not-disabled:translate-y-px disabled:cursor-not-allowed',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white hover:not-disabled:bg-primary-strong disabled:bg-primary-disabled',
        secondary:
          'border-border-input bg-surface font-medium text-fg hover:not-disabled:bg-surface-muted disabled:text-fg-muted disabled:opacity-60',
        danger:
          'border-border-input bg-surface font-medium text-danger hover:not-disabled:bg-surface-muted disabled:text-fg-muted disabled:opacity-60',
        ghost:
          'bg-transparent font-medium text-primary hover:not-disabled:bg-primary-soft disabled:text-fg-muted disabled:opacity-60',
      },
      size: {
        sm: 'h-9 rounded-button-sm px-3 text-label',
        md: 'h-11 rounded-control px-[18px] text-body',
        lg: 'h-12 rounded-button-lg px-6 text-button-lg',
      },
      block: {
        true: 'flex w-full',
      },
      loading: {
        // Spinner atom을 import하지 않고 ::before로 표시 (atoms끼리 import 금지 규칙)
        true: "before:size-3.5 before:animate-spin before:rounded-full before:border-2 before:border-current before:border-t-transparent before:content-['']",
      },
    },
    compoundVariants: [{ variant: 'primary', loading: true, className: 'disabled:bg-primary disabled:opacity-85' }],
    defaultVariants: { variant: 'primary', size: 'md', block: false, loading: false },
  },
);

/**
 * 버튼
 *
 * @param {object} props
 * @param {'primary' | 'secondary' | 'danger' | 'ghost'} [props.variant='primary']
 * @param {'sm' | 'md' | 'lg'} [props.size='md'] sm 36px · md 44px · lg 48px
 * @param {boolean} [props.block=false] 부모 너비에 꽉 차게 (폼 제출 버튼)
 * @param {boolean} [props.loading=false] 처리 중 표시 + 클릭 막기
 * @param {'button' | 'submit' | 'reset'} [props.type='button']
 * @param {string} [props.className] 바깥에서 덧붙일 클래스 (겹치면 이쪽이 이김)
 * @param {import('react').ReactNode} props.children
 *
 * 사용 예: <Button variant="primary" size="lg" block type="submit" loading={submitting}>로그인</Button>
 */
export default function Button({
  variant,
  size,
  block = false,
  loading = false,
  type = 'button',
  disabled,
  className,
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, block, loading }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {children}
    </button>
  );
}
