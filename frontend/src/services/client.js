import axios from 'axios';
import { useAuthStore } from '../store/authStore.js';

/**
 * Backend API 공통 axios 인스턴스
 *
 * - 주소는 frontend/.env의 VITE_API_URL. 개발 서버(npm run dev)에서만 없으면 로컬 백엔드(.env.example과 같은 값)를 씁니다.
 *   배포 빌드에서 빠지면 요청을 보내지 않고 "API 주소가 설정되지 않았습니다." 오류를 돌려줘 설정 누락을 바로 알 수 있습니다.
 * - 로그인 상태면 Authorization: Bearer <token>을 자동으로 붙입니다.
 * - 현재 토큰을 붙인 요청이 401이면 만료로 보고 로그아웃합니다. (화면 이동은 ProtectedRoute가 처리)
 *   로그인 요청 자체의 401(LOGIN_FAILED)은 토큰이 없으므로 로그아웃하지 않고 폼에 표시합니다.
 */
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8080/api' : '');
const CONFIG_ERROR = 'CONFIG_ERROR';

const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  if (!API_URL) return Promise.reject(Object.assign(new Error('VITE_API_URL is not set'), { code: CONFIG_ERROR }));
  const { token } = useAuthStore.getState();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    // 지금 로그인 토큰으로 보낸 요청이 401일 때만 로그아웃합니다.
    // 이전 세션의 늦은 401이 새로 로그인한 세션을 지우지 않게 하기 위해서입니다.
    const { token } = useAuthStore.getState();
    const sentAuth = error.config?.headers?.Authorization;
    if (error.response?.status === 401 && token && sentAuth === `Bearer ${token}`) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  },
);

const NETWORK_ERROR_MESSAGE = '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
const UNKNOWN_ERROR_MESSAGE = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
const CONFIG_ERROR_MESSAGE = 'API 주소가 설정되지 않았습니다. 관리자에게 문의해 주세요.';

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
