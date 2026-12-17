import { cn } from '../../utils/cn.js';

/** @param {boolean} [props.compact=false] 마크만 보이고 이름은 스크린 리더에만 읽힘 */
export default function Logo({ compact = false, className }) {
  return (
    <div className={cn('flex items-center gap-2 text-section font-bold tracking-tight', className)}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" className="fill-primary" />
        <path d="M8 10l3 9 3-7 3 7 3-9" className="fill-none stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={compact ? 'sr-only' : undefined}>WorkHelper</span>
    </div>
  );
}