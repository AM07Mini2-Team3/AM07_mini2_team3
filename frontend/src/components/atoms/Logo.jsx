import { cn } from '../../utils/cn.js';

/**
 * @param {boolean} [props.compact=false] 마크만 보이고 이름은 스크린 리더에만 읽힘
 * @param {number} [props.size=28] 마크 크기(px). 첫 로딩 화면(SplashScreen)은 48
 */
export default function Logo({ compact = false, size = 28, className }) {
  return (
    <div className={cn('flex items-center gap-2 text-section-title font-bold tracking-tight', className)}>
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" className="fill-primary" />
        <path d="M8 10l3 9 3-7 3 7 3-9" className="fill-none stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={compact ? 'sr-only' : undefined}>WorkHelper</span>
    </div>
  );
}
