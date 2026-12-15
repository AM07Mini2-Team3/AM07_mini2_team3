import { cn } from '../../utils/cn.js';

/**
 * 불러오는 동안 내용 자리를 채우는 회색 막대
 * 크기는 Tailwind 클래스로 지정합니다.
 *
 * @param {object} props
 * @param {'text' | 'pill'} [props.shape='text'] pill은 배지 자리
 * @param {string} [props.className] 크기 지정 (예: 'w-2/5 h-3.5', 'w-18 h-5.5')
 *
 * 사용 예: <Skeleton className="w-2/5" />  <Skeleton shape="pill" className="w-18 h-5.5" />
 */
export default function Skeleton({ shape = 'text', className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block h-3.5 w-full animate-pulse bg-divider',
        shape === 'pill' ? 'rounded-full' : 'rounded-tag',
        className,
      )}
    />
  );
}
