import { useEffect, useRef, useState } from 'react';
import Button from '../atoms/Button.jsx';
import Input from '../atoms/Input.jsx';
import ErrorMessage from '../molecules/ErrorMessage.jsx';
import FormField from '../molecules/FormField.jsx';
import { useFieldFocus } from '../../hooks/useFieldFocus.js';
import { getVerificationCodeError } from '../../utils/authValidation.js';

/**
 * 계정 등록 2단계: 메일로 받은 6자리 인증 코드 입력 → "계정 등록"
 *
 * @param {object} props
 * @param {string} props.email 코드를 요청한 이메일 (안내에 표시)
 * @param {string} props.notice 코드 요청 응답 message. 정보가 맞지 않아도 같은 문구이므로 성공을 단정하지 않음
 * @param {number} props.expiresIn 코드 유효 시간(초)
 * @param {number} props.resendAfter 다시 받기까지 기다릴 시간(초)
 * @param {(verificationCode: string) => Promise<import('../../types.js').ApiResult>} props.onSubmit
 * @param {() => Promise<import('../../types.js').ApiResult>} props.onResend 성공 data의 resendAfter로 다시 카운트다운
 * @param {() => void} props.onEdit "정보 수정" (1단계로, 입력값 유지)
 */
export default function SignupCodeForm({ email, notice, expiresIn, resendAfter, onSubmit, onResend, onEdit }) {
  const [code, setCode] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [resendIn, setResendIn] = useState(resendAfter);
  const formRef = useRef(null);
  const requestFocus = useFieldFocus(formRef, { pending, onMount: true });

  const codeError = getVerificationCodeError(code);
  const fieldError = (submitted && codeError) || serverErrors.verificationCode;

  // 다시 받기 카운트다운 (1초씩). 실제 제한은 서버가 지키므로 화면 표시용입니다.
  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  function showFailure(result) {
    setFormError(result?.message ?? '');
    setServerErrors(result?.fieldErrors ?? {});
  }

  function handleChange(event) {
    setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
    setServerErrors({});
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    requestFocus();
    if (pending || codeError) return;

    setPending(true);
    setFormError('');
    setServerErrors({});
    const result = await onSubmit(code);
    if (!result?.ok) showFailure(result);
    setPending(false);
  }

  async function handleResend() {
    setPending(true);
    setFormError('');
    setServerErrors({});
    const result = await onResend();
    setPending(false);
    requestFocus();
    if (!result?.ok) {
      showFailure(result);
      return;
    }
    setResendIn(result.data?.resendAfter ?? resendAfter);
    setCode('');
    setSubmitted(false);
  }

  return (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <div role="status" className="flex flex-col gap-1 rounded-control bg-primary-soft px-3.5 py-3 text-label">
        <span className="text-fg-secondary">{notice}</span>
        <span className="font-semibold text-fg">{email}</span>
      </div>
      <ErrorMessage message={formError} />
      <FormField
        label="인증 코드"
        hint={`메일로 받은 숫자 6자리를 ${Math.round(expiresIn / 60)}분 안에 입력해 주세요.`}
        error={fieldError}
        required
      >
        <Input
          name="verificationCode"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={handleChange}
          disabled={pending}
          data-autofocus
        />
      </FormField>
      <Button type="submit" block loading={pending}>
        {pending ? '처리 중…' : '계정 등록'}
      </Button>
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onEdit} disabled={pending}>
          정보 수정
        </Button>
        <Button variant="secondary" size="sm" onClick={handleResend} disabled={pending || resendIn > 0}>
          {resendIn > 0 ? `코드 다시 받기 (${resendIn}초)` : '코드 다시 받기'}
        </Button>
      </div>
    </form>
  );
}
