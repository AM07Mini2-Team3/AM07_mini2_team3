import { ROUTES } from './routes.js';

export const MAIN_MENUS = [
  { to: ROUTES.HOME, label: '홈', icon: 'home', end: true },
  { to: ROUTES.CHAT, label: 'AI 도우미', icon: 'sparkle' },
  { to: ROUTES.LEAVES, label: '휴가', icon: 'calendar' },
  { to: ROUTES.SUPPLIES, label: '비품', icon: 'desk' },
  { to: ROUTES.NOTICES, label: '공지사항', icon: 'notice' },
];

export const ADMIN_MENUS = [{ to: ROUTES.ADMIN_APPROVALS, label: '승인 관리', icon: 'check' }];