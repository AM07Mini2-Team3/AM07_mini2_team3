/* 로그인·계정 등록 입력 검증. 규칙은 Backend DTO와 같게 맞춥니다. (docs/4.API_설계서.md 4장) */

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VERIFICATION_CODE_FORMAT = /^\d{6}$/;

export function getEmailError(email) {
  if (!email) return '이메일을 입력해 주세요.';
  if (email.length > 254 || !EMAIL_FORMAT.test(email)) return '올바른 이메일을 입력해 주세요.';
  return '';
}

/** 계정 등록 1단계(정보 입력) 검증. 값은 공백 정리·소문자 변환을 마친 상태로 받습니다. */
export function getSignupInfoErrors({ email, name, password, passwordConfirm }) {
  const errors = {
    email: getEmailError(email),
    name: '',
    password: '',
    passwordConfirm: '',
  };

  if (!name) errors.name = '이름을 입력해 주세요.';
  else if (name.length > 100) errors.name = '이름은 100자 이하로 입력해 주세요.';

  if (!password.trim()) {
    errors.password = '비밀번호를 입력해 주세요.';
  } else if (password.length < 8 || password.length > 20) {
    errors.password = '비밀번호는 8~20자로 입력해 주세요.';
  } else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    errors.password = '비밀번호에 영문과 숫자를 포함해 주세요.';
  }

  if (!passwordConfirm.trim()) {
    errors.passwordConfirm = '비밀번호 확인을 입력해 주세요.';
  } else if (password !== passwordConfirm) {
    errors.passwordConfirm = '비밀번호가 일치하지 않습니다.';
  }

  return errors;
}

/** 계정 등록 2단계(인증 코드) 검증: 숫자 6자리 */
export function getVerificationCodeError(code) {
  if (!code) return '인증 코드를 입력해 주세요.';
  if (!VERIFICATION_CODE_FORMAT.test(code)) return '메일로 받은 숫자 6자리를 입력해 주세요.';
  return '';
}
