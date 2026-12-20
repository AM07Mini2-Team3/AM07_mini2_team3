import { useAuthStore } from '../store/authStore.js';
import client, { callApi } from './client.js';

/*
 * 인증 API (요청·응답 필드: docs/4.API_설계서.md 4장)
 * 모든 함수는 Promise<ApiResult>를 돌려줍니다. (types.js)
 */

/* 로그인. 성공 data는 LoginResult */
export function login({ email, password }) {
  return callApi(client.post('/auth/login', { email, password }));
}

/*
 * 시연용 데모 직원 바로 로그인 (POST /auth/demo-login, 본문 없음). 성공 data는 login과 같은 LoginResult
 * 서버가 정해 둔 일반 직원 계정 하나에만 토큰을 발급하므로 프론트에는 계정 정보를 두지 않습니다.
 * 서버에서 꺼 두면 404, 너무 자주 부르면 429
 */
export function demoLogin(admin = false) {
  const path = admin ? '/auth/admin-demo-login' : '/auth/demo-login';
  return callApi(client.post(path, null, { skipAuth: true, skipRefresh: true }));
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

/*
 * 로그아웃: 로컬 로그인 상태를 먼저 지우고, 서버에 Refresh Token 폐기를 요청합니다. (POST /auth/logout)
 * 서버 요청이 실패해도 사용자에게 따로 알리지 않습니다. 화면에서는 이미 로그아웃됐고,
 * 폐기되지 않은 Refresh Token은 최초 발급 7일 뒤 만료됩니다. (docs/6.Frontend_개발_명세서.md 7.3)
 * 서버 응답을 기다리지 않으므로 호출한 쪽은 바로 로그인 화면으로 이동하면 됩니다.
 */
export function logout() {
  const { refreshToken, token, employee } = useAuthStore.getState();
  useAuthStore.getState().logout();
  if (employee?.adminDemo && token) {
    client.post('/admin-demo/logout', null, {
      skipAuth: true, skipRefresh: true, headers: { Authorization: 'Demo ' + token },
    }).catch(() => {});
    return;
  }
  if (refreshToken) {
    client.post('/auth/logout', { refreshToken }, { skipAuth: true, skipRefresh: true }).catch(() => {});
  }
}
