import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore.js';
import { logout } from '../../../services/authService.js';
import { ADMIN_MENUS, MAIN_MENUS } from '../../../constants/menus.js';
import { ROLE } from '../../../constants/role.js';
import { ROUTES } from '../../../constants/routes.js';
import { cn } from '../../../utils/cn.js';
import Logo from '../../atoms/Logo.jsx';
import Avatar from '../../atoms/Avatar.jsx';
import Button from '../../atoms/Button.jsx';
import NavItem from '../../molecules/NavItem.jsx';

export default function Sidebar({ open, onNavigate }) {
  const navigate = useNavigate();
  const employee = useAuthStore((s) => s.employee);
  const isAdmin = employee?.role === ROLE.ADMIN;

  // 서버 로그아웃(Refresh Token 폐기) + 로컬 상태 정리
  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const goChat = () => {
    onNavigate?.();
    navigate(ROUTES.CHAT);
  };

  return (
    <aside
      className={cn(
        'flex w-60 flex-none flex-col gap-5 rounded-card border border-border bg-surface p-4',
        'md:sticky md:top-5 md:max-h-[calc(100vh-40px)] md:overflow-y-auto',
        'max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-30 max-md:w-[min(280px,85vw)] max-md:overflow-y-auto max-md:rounded-l-none max-md:transition-transform motion-reduce:max-md:transition-none',
        open ? 'max-md:translate-x-0' : 'max-md:-translate-x-[105%]',
      )}
    >
      <Logo />

      <div className="flex items-center gap-3 rounded-button-lg border border-border p-3">
        <Avatar>{employee?.name?.[0] ?? '?'}</Avatar>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-body font-semibold">{employee?.name ?? '사용자'}</span>
          <span className="text-caption text-fg-muted">{[employee?.departmentName, employee?.position].filter(Boolean).join(' · ')}</span>
        </div>
      </div>

      <nav aria-label="주 메뉴" className="flex flex-col gap-0.5">
        {MAIN_MENUS.map((m) => (
          <NavItem key={m.to} {...m} onClick={onNavigate}>{m.label}</NavItem>
        ))}
      </nav>

      {isAdmin && (
        <div className="flex flex-col gap-0.5 border-t border-border pt-4">
          <span className="px-3 pb-2 text-caption text-fg-muted">관리자</span>
          {ADMIN_MENUS.map((m) => (
            <NavItem key={m.to} {...m} onClick={onNavigate}>{m.label}</NavItem>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-button-lg bg-primary p-4 text-white">
        <strong className="text-body font-semibold">규정이 궁금할 땐</strong>
        <span className="text-label leading-relaxed text-primary-soft">취업규칙 · 복리후생 · 비품 규정을 AI 도우미가 근거와 함께 알려 드려요.</span>
        <Button variant="secondary" size="sm" className="self-start rounded-full" onClick={goChat}>질문하러 가기</Button>
      </div>

      <Button variant="secondary" onClick={handleLogout}>로그아웃</Button>
    </aside>
  );
}