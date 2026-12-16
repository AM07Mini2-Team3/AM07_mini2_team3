import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import Input from '../atoms/Input.jsx';
import { cn } from '../../utils/cn.js';

/**
 * 비밀번호 입력 + 보기/숨기기 버튼
 * FormField 안에 넣으면 id·aria 속성이 그대로 입력창에 연결됩니다.
 *
 * @param {object} props
 * @param {string} [props.className] 입력창에 덧붙일 클래스
 *
 * 그 밖의 속성(name, value, onChange, autoComplete, disabled 등)은 Input에 그대로 전달됩니다.
 * 사용 예: <PasswordInput name="password" autoComplete="current-password" value={values.password} onChange={handleChange} />
 */
export default function PasswordInput({ className, disabled, ...rest }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input {...rest} disabled={disabled} type={visible ? 'text' : 'password'} className={cn('pr-11', className)} />
      <button
        type="button"
        aria-label="비밀번호 보기"
        aria-pressed={visible}
        disabled={disabled}
        onClick={() => setVisible((current) => !current)}
        className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-control text-fg-muted hover:text-fg disabled:cursor-not-allowed disabled:opacity-60"
      >
        {/* 보일 때는 '가리기'(눈에 사선), 가려져 있을 때는 '보기'(눈) 아이콘 */}
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
