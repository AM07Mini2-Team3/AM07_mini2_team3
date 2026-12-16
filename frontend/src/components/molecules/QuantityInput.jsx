import { Minus, Plus } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import Button from '../atoms/Button.jsx';
import Input from '../atoms/Input.jsx';

/**
 * 수량 입력 (− 버튼 · 숫자 입력 · + 버튼)
 * 직접 입력도 되고, 버튼은 min~max 안에서만 1씩 바꿉니다. 값은 입력 중 빈 칸을 허용하려고 문자열로 주고받습니다.
 * FormField 안에 넣으면 id · aria-invalid · aria-describedby가 가운데 입력창에 연결됩니다.
 *
 * @param {object} props
 * @param {string} props.value 숫자 문자열 (입력 중에는 '' 가능)
 * @param {(value: string) => void} props.onChange
 * @param {number} [props.min=1]
 * @param {number} [props.max=10]
 * @param {string} [props.unit] 입력창 오른쪽 단위 (예: '개')
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.className]
 *
 * 그 밖의 속성(id, name, aria-*, required 등)은 가운데 <input>에 전달됩니다.
 * 사용 예: <FormField label="수량"><QuantityInput name="quantity" value={values.quantity} onChange={setQuantity} unit="개" /></FormField>
 */
export default function QuantityInput({ value, onChange, min = 1, max = 10, unit, disabled = false, className, ...inputProps }) {
  const number = Number(value);
  const valid = value !== '' && Number.isFinite(number);
  // 빈 칸이거나 숫자가 아니면 어느 버튼이든 최솟값부터 시작
  const step = (delta) => onChange(String(valid ? Math.min(max, Math.max(min, Math.trunc(number) + delta)) : min));

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button variant="secondary" className="w-11 flex-none px-0" aria-label="수량 줄이기" disabled={disabled || (valid && number <= min)} onClick={() => step(-1)}>
        <Minus size={16} aria-hidden="true" />
      </Button>
      <Input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        // 브라우저 기본 위아래 화살표는 옆 버튼과 겹쳐서 숨김
        className="w-20 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        {...inputProps}
      />
      <Button variant="secondary" className="w-11 flex-none px-0" aria-label="수량 늘리기" disabled={disabled || (valid && number >= max)} onClick={() => step(1)}>
        <Plus size={16} aria-hidden="true" />
      </Button>
      {unit && <span className="text-body text-fg-secondary">{unit}</span>}
    </div>
  );
}
