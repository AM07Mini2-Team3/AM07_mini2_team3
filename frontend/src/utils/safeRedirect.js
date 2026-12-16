import { GUEST_ONLY_PATHS, ROUTES } from '../constants/routes.js';

/**
 * 로그인 후 돌아갈 주소(callbackUrl)를 안전한 내부 경로로 정리합니다.
 * 외부 주소(https://..., //evil.com)나 로그인 전용 화면이면 홈으로 보냅니다. (오픈 리다이렉트 방지)
 *
 * @param {string | null | undefined} value 예: '/leaves?page=2'
 * @returns {string}
 */
export function safeCallbackPath(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return ROUTES.HOME;
  const pathname = value.split(/[?#]/)[0];
  if (GUEST_ONLY_PATHS.includes(pathname)) return ROUTES.HOME;
  return value;
}
