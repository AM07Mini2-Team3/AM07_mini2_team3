import { useRef, useState } from 'react';
import Button from '../atoms/Button.jsx';
import Input from '../atoms/Input.jsx';
import ErrorMessage from '../molecules/ErrorMessage.jsx';
import FormField from '../molecules/FormField.jsx';
import PasswordInput from '../molecules/PasswordInput.jsx';
import { useFieldFocus } from '../../hooks/useFieldFocus.js';
import { getEmailError } from '../../utils/authValidation.js';

/**
 * 로그인 폼. 입력 검증 후 onSubmit을 호출하고, 그 결과로 오류를 표시합니다. (API 호출은 페이지가 함)
 *
 * @param {object} props
 * @param {(form: { email: string, password: string }) => Promise<import('../../types.js').ApiResult>} props.onSubmit
 *   실패 결과면 message를 폼 위에, fieldErrors를 각 칸에 표시합니다. 성공하면 페이지가 화면을 이동합니다.
 */
export default function LoginForm({ onSubmit }) {
  const [values, setValues] = useState({ email: '', password: '' });
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const formRef = useRef(null);
  // 실패 뒤 포커스: 오류 칸 → 없으면 비밀번호 칸(data-autofocus)
  const requestFocus = useFieldFocus(formRef, { pending });

  const email = values.email.trim().toLowerCase();
  const errors = {
    email: getEmailError(email),
    password: values.password.trim() ? '' : '비밀번호를 입력해 주세요.',
  };

  /** 입력 규칙 오류(제출 후에만) → 없으면 서버가 보낸 칸 오류 */
  const fieldError = (name) => (submitted && errors[name]) || serverErrors[name];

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
    if (pending || errors.email || errors.password) return;

    setPending(true);
    setFormError('');
    setServerErrors({});
    const result = await onSubmit({ email, password: values.password });
    if (!result?.ok) {
      setFormError(result?.message ?? '');
      setServerErrors(result?.fieldErrors ?? {});
      setPending(false);
    }
  }

  return (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={formError} />
      <FormField label="이메일" error={fieldError('email')} required>
        <Input
          type="email"
          name="email"
          autoComplete="username"
          maxLength={254}
          value={values.email}
          onChange={handleChange}
          disabled={pending}
        />
      </FormField>
      <FormField label="비밀번호" error={fieldError('password')} required>
        <PasswordInput
          name="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          disabled={pending}
          data-autofocus
        />
      </FormField>
      <Button type="submit" block loading={pending}>
        {pending ? '로그인 중…' : '로그인'}
      </Button>
    </form>
  );
}
