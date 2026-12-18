import { ROUTES } from './routes.js';

export const MAIN_MENUS = [
  { to: ROUTES.HOME, label: '홈', icon: 'home', end: true },
  { to: ROUTES.CHAT, label: 'AI 도우미', icon: 'sparkle' },
  { to: ROUTES.DOCUMENTS, label: '문서 자동화', icon: 'doc' },
  { to: ROUTES.LEAVES, label: '휴가', icon: 'calendar' },
  { to: ROUTES.SUPPLIES, label: '비품', icon: 'desk' },
  { to: ROUTES.NOTICES, label: '공지사항', icon: 'notice' },
];

/** 관리자에게만 보이는 메뉴 (주소는 AdminRoute로도 막음) */
export const ADMIN_MENUS = [
  { to: ROUTES.ADMIN_APPROVALS, label: '승인 관리', icon: 'check' },
  { to: ROUTES.ADMIN_DOCUMENTS, label: '규정 문서', icon: 'db' },
];

/** 헤더 '새 신청' 메뉴 */
export const NEW_REQUEST_MENUS = [
  { to: ROUTES.LEAVES, label: '휴가 신청', description: '연차 · 반차 · 병가', icon: 'calendar' },
  { to: ROUTES.SUPPLIES, label: '비품 신청', description: '사무용품 · 장비', icon: 'desk' },
];

/** 지금 주소에 해당하는 메뉴 (하위 주소 /notices/3 도 공지사항으로 봄) */
export function findCurrentMenu(pathname) {
  return [...MAIN_MENUS, ...ADMIN_MENUS].find((m) =>
    m.end ? pathname === m.to : pathname === m.to || pathname.startsWith(`${m.to}/`),
  );
}
