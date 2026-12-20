import { useAuthStore } from '../store/authStore.js';
import client, { callApi } from './client.js';

/*
 * 인증 API (요청·응답 필드: docs/4.API_설계서.md 4장)
 * 모든 함수는 Promise<ApiResult>를 돌려줍니다. (types.js)
 */

// 만료된 관리자 체험 정보가 남아 있어도 인증 요청에는 세션을 붙이지 않는다.
const publicAuth = { skipAuth: true, skipRefresh: true };

/* 로그인. 성공 data는 LoginResult */
export function login({ email, password }) {
  return callApi(client.post('/auth/login', { email, password }, publicAuth));
}

/*
 * 시연용 데모 직원 바로 로그인 (POST /auth/demo-login, 본문 없음). 성공 data는 login과 같은 LoginResult
 * 서버가 정해 둔 일반 직원 계정 하나에만 토큰을 발급하므로 프론트에는 계정 정보를 두지 않습니다.
 * 서버에서 꺼 두면 404, 너무 자주 부르면 429
 */
export function demoLogin(admin = false) {
  const path = admin ? '/auth/admin-demo-login' : '/auth/demo-login';
  return callApi(client.post(path, null, publicAuth));
}

/* 계정 등록 1단계: 인증 코드 메일 요청 (비밀번호는 보내지 않음). 정보가 맞지 않아도 같은 성공 응답 */
export function sendSignupCode({ email, name }) {
  return callApi(client.post('/auth/signup/verification-code', { email, name }, publicAuth));
}

/* 계정 등록 2단계: 인증 코드 + 비밀번호로 등록 */
export function signup({ email, name, verificationCode, password, passwordConfirm }) {
  return callApi(
    client.post('/auth/signup', { email, name, verificationCode, password, passwordConfirm }, publicAuth),
  );
}

// 체험은 서버 폐기를 확인한 뒤 종료한다. 응답 유실 후 재시도하면 이미 폐기된 세션은 401이다.
export async function logout() {
  const { refreshToken, token, employee, sessionId } = useAuthStore.getState();
  if (employee?.adminDemo && token) {
    try {
      const response = await client.post('/admin-demo/logout', null, {
        ...publicAuth, sessionId, headers: { Authorization: 'Demo ' + token },
      });
      if (response.data?.success !== true) return false;
    } catch (error) {
      if (error.response?.status !== 401) return false;
    }
    if (useAuthStore.getState().sessionId !== sessionId) return false;
    useAuthStore.getState().logout();
    return true;
  }

  // 일반·직원 데모는 기존처럼 로컬 세션을 먼저 지운다.
  useAuthStore.getState().logout();
  if (refreshToken) {
    client.post('/auth/logout', { refreshToken }, publicAuth).catch(() => {});
  }
  return true;
}
