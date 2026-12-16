import { useRef, useState } from 'react';
import Button from '../atoms/Button.jsx';
import Input from '../atoms/Input.jsx';
import ErrorMessage from '../molecules/ErrorMessage.jsx';
import FormField from '../molecules/FormField.jsx';
import PasswordInput from '../molecules/PasswordInput.jsx';
import { useFieldFocus } from '../../hooks/useFieldFocus.js';
import { getSignupInfoErrors } from '../../utils/authValidation.js';

const EMPTY_INFO = { email: '', name: '', password: '', passwordConfirm: '' };

/**
 * 계정 등록 1단계: 이메일·이름·비밀번호 입력 → "인증 코드 보내기"
 *
 * @param {object} props
 * @param {{ email: string, name: string, password: string, passwordConfirm: string }} [props.initialValues]
 *   "정보 수정"으로 돌아왔을 때 이전 입력값
 * @param {{ message: string, fieldErrors: Record<string, string> }} [props.initialError]
 *   2단계에서 받은 1단계 칸 오류
 * @param {boolean} [props.autoFocus=false] 처음 그려질 때 첫 칸(오류가 있으면 그 칸)으로 포커스
 * @param {(info: { email: string, name: string, password: string, passwordConfirm: string }) => Promise<import('../../types.js').ApiResult>} props.onSubmit
 *   성공하면 페이지가 2단계로 넘깁니다. 실패 결과는 이 폼에 표시합니다.
 */
export default function SignupInfoForm({ initialValues, initialError, autoFocus = false, onSubmit }) {
  const [values, setValues] = useState(initialValues ?? EMPTY_INFO);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState(initialError?.message ?? '');
  const [serverErrors, setServerErrors] = useState(initialError?.fieldErrors ?? {});
  const formRef = useRef(null);
  const requestFocus = useFieldFocus(formRef, { pending, onMount: autoFocus });

  const info = {
    email: values.email.trim().toLowerCase(),
    name: values.name.trim(),
    password: values.password,
    passwordConfirm: values.passwordConfirm,
  };
  const errors = getSignupInfoErrors(info);
  const fieldError = (name) => (submitted && errors[name]) || serverErrors[name];

  // 비밀번호 확인: 비밀번호 길이만큼 입력했으면 제출 전에도 일치 여부를 바로 알려 줌
  const confirmTyped = values.passwordConfirm.length > 0 && values.passwordConfirm.length >= values.password.length;
  const passwordsMatch = values.passwordConfirm.length > 0 && values.password === values.passwordConfirm;
  const confirmError = fieldError('passwordConfirm') || (confirmTyped && !passwordsMatch ? errors.passwordConfirm : '');

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setServerErrors((previous) => ({ ...previous, [name]: undefined }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    requestFocus();
    if (pending || Object.values(errors).some(Boolean)) return;

    setPending(true);
    setFormError('');
    setServerErrors({});
    const result = await onSubmit(info);
    if (!result?.ok) {
      setFormError(result?.message ?? '');
      setServerErrors(result?.fieldErrors ?? {});
      setPending(false);
    }
  }

  return (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={formError} />
      <FormField
        label="이메일"
        hint="인사 정보에 등록된 사내 이메일을 입력해 주세요."
        error={fieldError('email')}
        required
      >
        <Input
          type="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          value={values.email}
          onChange={handleChange}
          disabled={pending}
          data-autofocus
        />
      </FormField>
      <FormField label="이름" error={fieldError('name')} required>
        <Input name="name" autoComplete="name" maxLength={100} value={values.name} onChange={handleChange} disabled={pending} />
      </FormField>
      <FormField
        label="비밀번호"
        hint="영문과 숫자를 포함해 8~20자로 입력해 주세요."
        error={fieldError('password')}
        required
      >
        <PasswordInput
          name="password"
          autoComplete="new-password"
          maxLength={20}
          value={values.password}
          onChange={handleChange}
          disabled={pending}
        />
      </FormField>
      <FormField
        label="비밀번호 확인"
        error={confirmError}
        success={passwordsMatch ? '비밀번호가 일치합니다.' : undefined}
        required
      >
        <PasswordInput
          name="passwordConfirm"
          autoComplete="new-password"
          maxLength={20}
          value={values.passwordConfirm}
          onChange={handleChange}
          disabled={pending}
        />
      </FormField>
      <Button type="submit" block loading={pending}>
        {pending ? '보내는 중…' : '인증 코드 보내기'}
      </Button>
    </form>
  );
}
