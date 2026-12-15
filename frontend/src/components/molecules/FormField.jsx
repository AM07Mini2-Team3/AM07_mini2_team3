import { Children, cloneElement, isValidElement, useId } from 'react';
import { cn } from '../../utils/cn.js';

/**
 * 라벨 + 입력 컴포넌트 + 도움말/오류 문구
 * 안에 넣은 입력 컴포넌트에 id, aria-invalid, aria-describedby를 자동으로 연결합니다.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.hint] 입력 방법 안내 (오류가 있으면 오류 문구가 대신 보임)
 * @param {string} [props.error] 검증 오류 문구
 * @param {boolean} [props.required=false] 라벨 옆 * 표시 + 입력에 required 전달
 * @param {string} [props.id] 입력 id (생략하면 자동 생성)
 * @param {string} [props.className]
 * @param {import('react').ReactElement} props.children Input · Select · Textarea 중 하나
 *
 * 사용 예:
 * <FormField label="사번" hint="숫자 7자리예요." error={errors.employeeNo} required>
 *   <Input name="employeeNo" inputMode="numeric" maxLength={7} value={values.employeeNo} onChange={handleChange} />
 * </FormField>
 */
export default function FormField({ label, hint, error, required = false, id, className, children }) {
  const autoId = useId();
  const fieldId = id ?? `field-${autoId}`;
  const messageId = `${fieldId}-message`;
  const message = error || hint;

  const child = Children.only(children);
  const control = isValidElement(child)
    ? cloneElement(child, {
        id: fieldId,
        required: required || child.props.required,
        ...(error && { 'aria-invalid': true }),
        ...(message && {
          'aria-describedby': [child.props['aria-describedby'], messageId].filter(Boolean).join(' '),
        }),
      })
    : child;

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className="text-label font-medium text-fg-secondary">
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {control}
      {message && (
        <span
          id={messageId}
          className={cn('flex items-center gap-1.5 text-caption', error ? 'text-danger' : 'text-fg-muted')}
        >
          {error && (
            <svg className="flex-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" />
            </svg>
          )}
          {message}
        </span>
      )}
    </div>
  );
}
