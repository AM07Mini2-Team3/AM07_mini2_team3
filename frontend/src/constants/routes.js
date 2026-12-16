/**
 * 화면 주소와 주소 파라미터를 한곳에서 관리합니다.
 * 라우트를 추가할 때는 여기에 먼저 등록하고, 코드에서는 문자열 대신 ROUTES.XXX를 씁니다.
 */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  CHAT: '/chat',
  LEAVES: '/leaves',
  SUPPLIES: '/supplies',
  NOTICES: '/notices',
  NOTICE_DETAIL: (id) => `/notices/${id}`,
  ADMIN_APPROVALS: '/admin/approvals',
};

/** 로그인 후 돌아갈 주소를 담는 쿼리 파라미터 이름 (예: /login?callbackUrl=%2Fleaves) */
export const CALLBACK_PARAM = 'callbackUrl';

/** 로그인 전에만 쓰는 화면. 로그인한 사람은 들어갈 수 없고, 로그인 후 이곳으로 돌려보내지 않습니다. */
export const GUEST_ONLY_PATHS = [ROUTES.LOGIN, ROUTES.SIGNUP];

/**
 * 로그인 화면 주소 + 돌아올 곳
 * @param {string} returnTo 예: '/leaves?page=2'
 */
export function loginPath(returnTo) {
  return `${ROUTES.LOGIN}?${CALLBACK_PARAM}=${encodeURIComponent(returnTo)}`;
}
