import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes.js';
import Icon from '../atoms/Icon.jsx';
import Sidebar from '../organisms/common/Sidebar.jsx';

export default function MainTemplate() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const close = () => setOpen(false);

  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col gap-3 p-3 md:flex-row md:items-start md:gap-5 md:p-5">
      {/* 768px 이하: 상단 바 + 햄버거 */}
      <header className="flex items-center gap-2 rounded-button-lg border border-border bg-surface px-2 py-1 md:hidden">
        <button
          type="button"
          aria-label="메뉴 열기"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="grid size-11 cursor-pointer place-items-center text-fg"
        >
          <Icon name={open ? 'close' : 'menu'} size={22} />
        </button>
        <strong>WorkHelper</strong>
      </header>

      <Sidebar open={open} onNavigate={close} />
      {open && <button type="button" aria-label="메뉴 닫기" onClick={close} className="fixed inset-0 z-20 bg-fg/40 md:hidden" />}

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>

      {pathname !== ROUTES.CHAT && (
        <Link
          to={ROUTES.CHAT}
          aria-label="AI 도우미 열기"
          className="fixed bottom-4 right-4 z-10 grid size-14 place-items-center rounded-card bg-primary text-white shadow-fab hover:bg-primary-strong hover:text-white md:bottom-7 md:right-7"
        >
          <Icon name="sparkle" size={24} />
        </Link>
      )}
    </div>
  );
}