import { cn } from '../../utils/cn.js';
import { fieldClasses } from './fieldClasses.js';

/**
 * 선택 목록 (네이티브 <select>: 키보드·스크린리더 지원을 그대로 사용)
 *
 * @param {object} props
 * @param {{ value: string, label: string }[]} props.options
 * @param {string} [props.placeholder] 첫 줄 안내 문구 (선택 불가)
 * @param {boolean} [props.invalid=false]
 * @param {string} [props.className] <select>에 적용
 *
 * 사용 예: <Select options={ITEM_OPTIONS} value={item} onChange={(e) => setItem(e.target.value)} placeholder="품목 선택" />
 */
export default function Select({ options, placeholder, invalid = false, className, ...rest }) {
  return (
    <div className="relative w-full">
      <select
        className={cn(fieldClasses, 'cursor-pointer appearance-none pr-9', className)}
        aria-invalid={invalid || rest['aria-invalid'] || undefined}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-fg-muted"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}
