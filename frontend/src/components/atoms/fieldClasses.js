/**
 * Input · Select · Textarea 공통 모양
 * 컴포넌트가 아니라 클래스 문자열이라 atoms끼리 import 금지 규칙에 해당하지 않습니다.
 */
export const fieldClasses = [
  'w-full min-h-11 rounded-control border border-border-input bg-surface px-3 text-body text-fg',
  'transition-[border-color,box-shadow] duration-150 ease-out',
  'placeholder:text-fg-muted',
  'hover:not-disabled:border-primary-disabled',
  'focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20',
  'aria-invalid:border-danger aria-invalid:focus:ring-danger-border',
  'disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-fg-muted',
].join(' ');
