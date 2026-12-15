import { cn } from '../../utils/cn.js';
import { fieldClasses } from './fieldClasses.js';

/**
 * 한 줄 입력창 (controlled: value · onChange를 밖에서 받음)
 *
 * @param {object} props
 * @param {boolean} [props.invalid=false] 오류 테두리. FormField 안에서는 자동으로 설정됨
 * @param {string} [props.className]
 *
 * 그 밖의 속성(type, value, onChange, placeholder, inputMode, maxLength, ref 등)은 <input>에 그대로 전달됩니다.
 * 사용 예: <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
 */
export default function Input({ invalid = false, className, ...rest }) {
  return (
    <input
      className={cn(fieldClasses, className)}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      {...rest}
    />
  );
}
