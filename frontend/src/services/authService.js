import client, { callApi } from './client.js';

/*
 * 인증 API (요청·응답 필드: docs/4.API_설계서.md 4장)
 * 모든 함수는 Promise<ApiResult>를 돌려줍니다. (types.js)
 */

/* 로그인. 성공 data는 LoginResult */
export function login({ email, password }) {
  return callApi(client.post('/auth/login', { email, password }));
}

/* 계정 등록 1단계: 인증 코드 메일 요청 (비밀번호는 보내지 않음). 정보가 맞지 않아도 같은 성공 응답 */
export function sendSignupCode({ email, name }) {
  return callApi(client.post('/auth/signup/verification-code', { email, name }));
}

/* 계정 등록 2단계: 인증 코드 + 비밀번호로 등록 */
export function signup({ email, name, verificationCode, password, passwordConfirm }) {
  return callApi(
    client.post('/auth/signup', { email, name, verificationCode, password, passwordConfirm }),
  );
}
