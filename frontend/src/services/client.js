import axios from 'axios';
import { useAuthStore } from '../store/authStore.js';

/**
 * Backend API 공통 axios 인스턴스
 *
 * - 주소는 frontend/.env의 VITE_API_URL. 개발 서버(npm run dev)에서만 없으면 로컬 백엔드(.env.example과 같은 값)를 씁니다.
 *   배포 빌드에서 빠지면 요청을 보내지 않고 "API 주소가 설정되지 않았습니다." 오류를 돌려줘 설정 누락을 바로 알 수 있습니다.
 * - 로그인 상태면 Authorization: Bearer <token>을 자동으로 붙입니다. (config.skipAuth면 붙이지 않음)
 * - 토큰 만료(보호 API의 401)면 Refresh Token으로 재발급받아 실패한 요청을 한 번 다시 보냅니다.
 *   재발급이 거부되면(Refresh Token 만료·폐기) 로그아웃합니다. (화면 이동은 ProtectedRoute가 처리) — docs/6.Frontend_개발_명세서.md 7.3
 * - 다시 보내는 것은 요청을 보낸 로그인 세션(authStore.sessionId)이 그대로일 때만입니다.
 *   그사이 로그아웃·재로그인했으면 다른 직원 명의로 다시 보내지 않도록 그대로 실패시킵니다.
 * - 로그인 요청 자체의 401(LOGIN_FAILED)은 토큰 없이 보낸 요청이라 재발급하지 않고 폼에 표시합니다.
 */
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8080/api' : '');
const CONFIG_ERROR = 'CONFIG_ERROR';
const SESSION_CHANGED = 'SESSION_CHANGED';

const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  if (!API_URL) return Promise.reject(Object.assign(new Error('VITE_API_URL is not set'), { code: CONFIG_ERROR }));
  const { token, sessionId, employee } = useAuthStore.getState();
  if ('sessionId' in config) {
    // 다시 보내는 요청: 토큰을 붙이기 직전에 세션을 한 번 더 확인 (다른 직원의 새 토큰이 붙지 않게)
    if (config.sessionId !== sessionId) return Promise.reject(Object.assign(new Error('session changed'), { code: SESSION_CHANGED, config }));
  } else {
    config.sessionId = sessionId; // 처음 보낼 때의 로그인 세션을 기록
  }
  if (token && !config.skipAuth) {
    if (employee?.adminDemo) {
      config.url = '/admin-demo' + config.url;
      config.headers.Authorization = 'Demo ' + token;
      config.adminDemo = true;
    } else {
      config.headers.Authorization = 'Bearer ' + token;
    }
  }
  return config;
});

const isSameSession = (sessionId) => useAuthStore.getState().sessionId === sessionId;

let refreshing = null; // 진행 중인 재발급. 여러 요청이 동시에 401을 받아도 재발급은 한 번만 합니다.

/**
 * POST /auth/refresh로 토큰을 재발급받아 저장합니다. (Access Token 없이 Refresh Token만 보냄)
 * 서버가 Refresh Token도 새 값으로 교체하므로 응답의 두 토큰을 함께 저장합니다.
 * 응답이 늦게 와서 그사이 로그아웃·재로그인했으면 저장하지 않습니다. (로그아웃이 되살아나지 않게)
 * ProtectedRoute도 화면을 보여 주기 전과 만료 직전에 이 함수로 미리 재발급합니다.
 * @returns {Promise<void>} 실패하면 reject
 */
export function refreshTokens() {
  if (!refreshing) {
    const { refreshToken, sessionId } = useAuthStore.getState();
    const request = refreshToken
      ? client.post('/auth/refresh', { refreshToken }, { skipAuth: true, skipRefresh: true })
      : Promise.reject(new Error('no refresh token'));
    refreshing = request
      .then(({ data: body }) => {
        if (!isSameSession(sessionId)) throw new Error('session changed');
        useAuthStore.getState().refreshed(body.data);
      })
      .catch((error) => {
        // 서버가 Refresh Token을 거부했을 때만 로그아웃 (네트워크 오류는 다음 요청에서 다시 시도)
        // 그사이 바뀐 세션은 지우지 않습니다
        const rejected = error.response && error.response.status < 500;
        if (rejected && isSameSession(sessionId)) useAuthStore.getState().logout();
        throw error;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const sentAuth = config?.headers?.Authorization;
    // 401이 아니거나, 토큰 없이 보낸 요청(로그인 등)이거나, 재발급·로그아웃 요청 자체이면 그대로 실패
    if (error.response?.status !== 401 || !sentAuth || config.skipRefresh) return Promise.reject(error);
    // 요청을 보낸 뒤 로그아웃·재로그인했으면 다시 보내지 않음
    if (!isSameSession(config.sessionId) || !useAuthStore.getState().token) return Promise.reject(error);

    if (config.adminDemo) {
      useAuthStore.getState().logout();
      return Promise.reject(error);
    }
    if (config.retried) {
      // 새 토큰으로 다시 보냈는데도 401: 권한·계정 상태 문제 → 지금 토큰으로 보낸 요청일 때만 로그아웃
      if (sentAuth === `Bearer ${useAuthStore.getState().token}`) useAuthStore.getState().logout();
      return Promise.reject(error);
    }
    config.retried = true;

    // 같은 세션의 다른 요청이 이미 재발급했다면(보낸 토큰 ≠ 현재 토큰) 재발급 없이 새 토큰으로 다시 보냄
    if (sentAuth === `Bearer ${useAuthStore.getState().token}`) {
      try {
        await refreshTokens();
      } catch {
        return Promise.reject(error);
      }
    }
    if (!isSameSession(config.sessionId)) return Promise.reject(error); // 재발급을 기다리는 사이 세션이 바뀜
    return client(config); // request 인터셉터가 현재 토큰을 다시 붙임
  },
);

const NETWORK_ERROR_MESSAGE = '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
const UNKNOWN_ERROR_MESSAGE = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
const CONFIG_ERROR_MESSAGE = 'API 주소가 설정되지 않았습니다. 관리자에게 문의해 주세요.';
const SESSION_CHANGED_MESSAGE = '로그인 상태가 바뀌어 요청을 보내지 않았습니다. 다시 시도해 주세요.';

/**
 * Backend 응답(ApiResponse)을 ApiResult(types.js)로 바꿉니다. 예외를 던지지 않습니다.
 * fieldErrors는 서버 error.fields이며, 키가 입력 name과 같아 FormField에 바로 연결합니다.
 *
 * @param {Promise<import('axios').AxiosResponse>} request client.get/post(...) 호출
 * @returns {Promise<import('../types.js').ApiResult>}
 */
export async function callApi(request) {
  try {
    const { data: body } = await request;
    return { ok: true, data: body?.data ?? null, message: body?.message ?? '' };
  } catch (error) {
    if (error.code === CONFIG_ERROR) {
      return { ok: false, status: 0, code: CONFIG_ERROR, message: CONFIG_ERROR_MESSAGE, fieldErrors: {} };
    }
    if (error.code === SESSION_CHANGED) {
      return { ok: false, status: 0, code: SESSION_CHANGED, message: SESSION_CHANGED_MESSAGE, fieldErrors: {} };
    }
    if (!error.response) {
      return { ok: false, status: 0, code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE, fieldErrors: {} };
    }
    const apiError = error.response.data?.error;
    return {
      ok: false,
      status: error.response.status,
      code: apiError?.code ?? 'UNKNOWN',
      message: apiError?.message || UNKNOWN_ERROR_MESSAGE,
      fieldErrors: apiError?.fields ?? {},
    };
  }
}

export default client;
