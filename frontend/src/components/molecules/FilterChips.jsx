import { cn } from '../../utils/cn.js';

/**
 * 목록 필터 칩 (하나만 선택). 선택 상태는 aria-pressed로 알립니다.
 *
 * @param {object} props
 * @param {string} props.label 묶음 이름 (스크린 리더용)
 * @param {{ value: string, label: string }[]} props.options value ''는 '전체' 같은 필터 없음
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.className]
 *
 * 사용 예: <FilterChips label="상태" options={STATUS_FILTERS} value={status} onChange={setStatus} />
 */
export default function FilterChips({ label, options, value, onChange, disabled = false, className }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-label font-medium',
              'transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60',
              selected
                ? 'border-primary bg-primary-soft text-primary-strong'
                : 'border-border-input bg-surface text-fg-muted hover:not-disabled:text-fg',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
