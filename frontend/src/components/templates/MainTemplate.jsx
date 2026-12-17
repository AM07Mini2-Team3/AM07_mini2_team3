import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { refreshPendingCounts } from '../../store/pendingCountStore.js';
import AppHeader from '../organisms/common/AppHeader.jsx';
import FabNav from '../organisms/common/FabNav.jsx';
import PillNav from '../organisms/common/PillNav.jsx';

/*
 * 로그인 후 공통 틀
 * 768px 이상: 왼쪽 가운데 떠 있는 알약 메뉴(PillNav) + 위쪽 헤더, 본문은 화면 폭을 그대로 씀
 * 768px 미만: 오른쪽 아래 동그란 버튼(FabNav)을 누르면 메뉴 아이콘이 위로 펼쳐짐
 */
export default function MainTemplate() {
  const { pathname } = useLocation();

  // 메뉴 옆 승인 대기 건수: 화면을 옮길 때마다 새로 받음 (신청·취소 직후는 각 화면에서 따로 부름)
  useEffect(() => {
    refreshPendingCounts();
  }, [pathname]);

  return (
    <div className="flex min-h-screen">
      <PillNav />

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 md:gap-5 md:py-5 md:pl-28 md:pr-6">
        <AppHeader />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <FabNav />
    </div>
  );
}
