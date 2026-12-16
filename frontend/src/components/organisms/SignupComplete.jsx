import { useRef } from 'react';
import Button from '../atoms/Button.jsx';
import { useFieldFocus } from '../../hooks/useFieldFocus.js';

/**
 * 계정 등록 3단계: 완료 안내. 나타나면 제목으로 포커스를 옮겨 스크린 리더에 알립니다.
 *
 * @param {object} props
 * @param {() => void} props.onLogin "로그인하러 가기"
 */
export default function SignupComplete({ onLogin }) {
  const sectionRef = useRef(null);
  useFieldFocus(sectionRef, { onMount: true });

  return (
    <div ref={sectionRef} className="flex flex-col items-center gap-3 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-approved-soft text-approved" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M5 12l5 5L20 7" />
        </svg>
      </span>
      <h2 tabIndex={-1} data-autofocus className="text-section-title font-semibold text-fg focus:outline-none">
        계정 등록이 완료되었습니다.
      </h2>
      <p className="text-body text-fg-secondary">등록한 이메일과 비밀번호로 로그인해 주세요.</p>
      <Button block onClick={onLogin} className="mt-2">
        로그인하러 가기
      </Button>
    </div>
  );
}
