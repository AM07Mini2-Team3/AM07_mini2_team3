import { GUEST_ONLY_PATHS, ROUTES } from '../constants/routes.js';

/**
 * 로그인 후 돌아갈 주소(callbackUrl)를 안전한 내부 경로로 정리합니다.
 * 외부 주소(https://..., //evil.com)나 로그인 전용 화면이면 홈으로 보냅니다. (오픈 리다이렉트 방지)
 * 브라우저는 주소 안의 탭·줄바꿈을 지우고 해석하므로('/\t/evil.com' → '//evil.com'),
 * 문자열 모양이 아니라 브라우저와 같은 방식(URL)으로 해석한 결과의 origin을 비교합니다.
 *
 * @param {string | null | undefined} value 예: '/leaves?page=2'
 * @returns {string}
 */
export function safeCallbackPath(value) {
  if (!value || !value.startsWith('/')) return ROUTES.HOME;

  let url;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    return ROUTES.HOME;
  }
  if (url.origin !== window.location.origin) return ROUTES.HOME;
  // '/.//evil.com'처럼 해석 뒤 '//'로 시작하면 navigate가 다른 출처 주소로 읽어 실패하므로 홈으로
  if (url.pathname.startsWith('//')) return ROUTES.HOME;
  if (GUEST_ONLY_PATHS.includes(routeKey(url.pathname))) return ROUTES.HOME;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * 고정된 인증 경로를 비교하기 위해 인코딩·대소문자·끝의 /를 정리합니다.
 * @param {string} pathname
 * @returns {string}
 */
export function routeKey(pathname) {
  let decodedPath = pathname;
  try {
    decodedPath = decodeURI(pathname);
  } catch {
    // 잘못된 인코딩은 라우터처럼 원문으로 비교합니다.
  }
  return decodedPath.replace(/\/+$/, '').toLowerCase() || '/';
}
