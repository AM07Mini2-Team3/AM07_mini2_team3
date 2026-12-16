import { cn } from '../../utils/cn.js';

export default function Logo({ className }) {
  return (
    <div className={cn('flex items-center gap-2 text-section font-bold tracking-tight', className)}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" className="fill-primary" />
        <path d="M8 10l3 9 3-7 3 7 3-9" className="fill-none stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>WorkHelper</span>
    </div>
  );
}