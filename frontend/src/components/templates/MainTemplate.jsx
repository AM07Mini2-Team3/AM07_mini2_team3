import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes.js';
import { refreshPendingCounts } from '../../store/pendingCountStore.js';
import Icon from '../atoms/Icon.jsx';
import AppHeader from '../organisms/common/AppHeader.jsx';
import PillNav from '../organisms/common/PillNav.jsx';
import Sidebar from '../organisms/common/Sidebar.jsx';

/*
 * 로그인 후 공통 틀
 * 768px 이상: 왼쪽 가운데 떠 있는 알약 메뉴(PillNav) + 위쪽 헤더, 본문은 화면 폭을 그대로 씀
 * 768px 미만: 헤더 왼쪽 버튼으로 서랍 메뉴(Sidebar)를 엶
 */
export default function MainTemplate() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const close = () => setOpen(false);

  // 메뉴 옆 승인 대기 건수: 화면을 옮길 때마다 새로 받음 (신청·취소 직후는 각 화면에서 따로 부름)
  useEffect(() => {
    refreshPendingCounts();
  }, [pathname]);

  return (
    <div className="flex min-h-screen">
      <PillNav />
      <Sidebar open={open} onNavigate={close} />
      {open && <button type="button" aria-label="메뉴 닫기" onClick={close} className="fixed inset-0 z-20 bg-fg/40 md:hidden" />}

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 md:gap-5 md:py-5 md:pl-28 md:pr-6">
        <AppHeader menuOpen={open} onMenuToggle={() => setOpen((v) => !v)} />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      {/* 640px 미만: 헤더의 'AI에게 묻기'가 숨으므로 바로가기 버튼으로 대신 */}
      {pathname !== ROUTES.CHAT && (
        <Link
          to={ROUTES.CHAT}
          aria-label="AI 도우미 열기"
          className="fixed bottom-4 right-4 z-10 grid size-14 place-items-center rounded-card bg-primary text-white shadow-fab hover:bg-primary-strong hover:text-white sm:hidden"
        >
          <Icon name="sparkle" size={24} />
        </Link>
      )}
    </div>
  );
}
