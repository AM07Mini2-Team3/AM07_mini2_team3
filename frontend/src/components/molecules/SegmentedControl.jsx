import { CircleAlert } from 'lucide-react';
import { useId } from 'react';
import { cn } from '../../utils/cn.js';

/**
 * 몇 개 중 하나를 고르는 버튼 묶음 (네이티브 radio: 화살표 키 이동·스크린 리더 지원을 그대로 사용)
 * 라벨은 fieldset의 legend로 연결되므로 FormField로 감싸지 않습니다.
 *
 * @param {object} props
 * @param {string} props.label 묶음 이름 (legend)
 * @param {string} props.name radio name
 * @param {{ value: string, label: string, hint?: string }[]} props.options hint는 버튼 안 작은 글씨
 * @param {string} props.value 선택된 값
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.error] 오류 문구
 * @param {boolean} [props.required=false]
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.hideLabel=false] 라벨을 화면에서 숨기고 스크린 리더에만 읽힘 (탭처럼 쓸 때)
 * @param {string} [props.className]
 *
 * 사용 예: <SegmentedControl label="유형" name="type" options={TYPE_OPTIONS} value={type} onChange={setType} />
 */
export default function SegmentedControl({
  label,
  name,
  options,
  value,
  onChange,
  error,
  required = false,
  disabled = false,
  hideLabel = false,
  className,
}) {
  const errorId = `${useId()}-error`;

  return (
    <fieldset
      className={cn('flex min-w-0 flex-col gap-1.5', className)}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      disabled={disabled}
    >
      <legend className={hideLabel ? 'sr-only' : 'mb-1.5 text-label font-medium text-fg-secondary'}>
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </legend>
      <div
        className={cn(
          'grid auto-cols-fr grid-flow-col gap-1 rounded-control border border-border-input bg-surface-muted p-1',
          error && 'border-danger',
        )}
      >
        {options.map((option) => (
          <label key={option.value} className="relative min-w-0 cursor-pointer has-disabled:cursor-not-allowed">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
              {...(error && { 'aria-invalid': true })}
            />
            <span
              className={cn(
                'flex min-h-9 flex-col items-center justify-center rounded-button-sm px-2 py-1 text-center text-label font-medium text-fg-muted',
                'transition-colors duration-150 ease-out hover:text-fg',
                'peer-checked:bg-surface peer-checked:text-primary-strong peer-checked:ring-1 peer-checked:ring-border',
                'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-primary',
                'peer-disabled:opacity-60',
              )}
            >
              {option.label}
              {option.hint && <span className="text-caption font-normal text-fg-muted">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <span id={errorId} className="flex items-center gap-1.5 text-caption text-danger">
          <CircleAlert size={14} className="flex-none" />
          {error}
        </span>
      )}
    </fieldset>
  );
}
