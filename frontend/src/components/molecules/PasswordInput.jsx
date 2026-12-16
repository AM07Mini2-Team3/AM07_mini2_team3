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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          {visible ? (
            <>
              <path d="M3 3l18 18" />
              <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a12.6 12.6 0 0 1-3 4.2M6.6 6.6A12.7 12.7 0 0 0 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 5.4-1.6" />
              <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </>
          ) : (
            <>
              <path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
