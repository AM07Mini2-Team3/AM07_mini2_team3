/**
 * 화면 주소와 주소 파라미터를 한곳에서 관리합니다.
 * 라우트를 추가할 때는 여기에 먼저 등록하고, 코드에서는 문자열 대신 ROUTES.XXX를 씁니다.
 */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  /** 시연용 링크: 들어오면 데모 직원 계정으로 바로 로그인 */
  DEMO: '/demo',
  ADMIN_DEMO: '/demo/admin',
  CHAT: '/chat',
  DOCUMENTS: '/documents',
  LEAVES: '/leaves',
  SUPPLIES: '/supplies',
  NOTICES: '/notices',
  NOTICE_DETAIL: (id) => `/notices/${id}`,
  NOTICE_NEW: '/notices/new',
  NOTICE_EDIT: (id) => `/notices/${id}/edit`,
  ADMIN_APPROVALS: '/admin/approvals',
  /** 발표 자료 (관리자 전용, 메뉴에 없음, 주소로만 들어감) */
  PRESENT: '/present',
  ADMIN_DOCUMENTS: '/admin/documents',
};

/** 로그인 후 돌아갈 주소를 담는 쿼리 파라미터 이름 (예: /login?callbackUrl=%2Fleaves) */
export const CALLBACK_PARAM = 'callbackUrl';

/** 로그인 전에만 쓰는 화면. 로그인한 사람은 들어갈 수 없고, 로그인 후 이곳으로 돌려보내지 않습니다. */
export const GUEST_ONLY_PATHS = [ROUTES.LOGIN, ROUTES.SIGNUP];

/**
 * 화면 주소 + 로그인 후 돌아올 곳. 돌아올 곳이 없으면 주소만 돌려줍니다.
 * 로그인 ↔ 계정 등록을 오갈 때도 callbackUrl을 이어 붙이는 데 씁니다.
 * @param {string} path 예: ROUTES.SIGNUP
 * @param {string | null | undefined} returnTo 예: '/leaves?page=2'
 */
export function withCallback(path, returnTo) {
  return returnTo ? `${path}?${CALLBACK_PARAM}=${encodeURIComponent(returnTo)}` : path;
}

/**
 * 로그인 화면 주소 + 돌아올 곳
 * @param {string | null | undefined} returnTo 예: '/leaves?page=2'
 */
export function loginPath(returnTo) {
  return withCallback(ROUTES.LOGIN, returnTo);
}
