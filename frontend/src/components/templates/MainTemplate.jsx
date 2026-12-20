import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore.js';
import client, { callApi } from '../../services/client.js';
import { ROUTES } from '../../constants/routes.js';
import Button from '../atoms/Button.jsx';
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
  const activeSession = useAuthStore((s) => s.sessionId);
  const adminDemo = useAuthStore((s) => s.employee?.adminDemo);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');

  async function reset() {
    if (resetting || !window.confirm('이 체험에서 작성한 신청과 공지를 초기화할까요?')) return;
    const { sessionId } = useAuthStore.getState();
    setResetting(true);
    const result = await callApi(client.post('/reset', null, { sessionId }));
    if (sessionId !== useAuthStore.getState().sessionId) return;
    setResetting(false);
    if (result.ok) window.location.replace(ROUTES.HOME);
    else setError(result.message);
  }

  // 메뉴 옆 승인 대기 건수: 화면을 옮길 때마다 새로 받음 (신청·취소 직후는 각 화면에서 따로 부름)
  useEffect(() => {
    refreshPendingCounts();
  }, [pathname, activeSession]);

  return (
    <div className="flex min-h-screen">
      <PillNav />

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 md:gap-5 md:py-5 md:pl-28 md:pr-6">
        <AppHeader />
        {adminDemo && (
          <aside className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-primary-soft px-4 py-2 text-label text-primary-strong">
            <div>
              <strong>관리자 체험 · 15분</strong>
              <p>신청과 공지는 내 체험에만 반영돼요. 규정 목록은 예시이며 AI에는 실제 개인정보를 입력하지 마세요.</p>
              {error && <p role="alert">{error}</p>}
            </div>
            <Button variant="ghost" size="sm" loading={resetting} onClick={reset}>체험 초기화</Button>
          </aside>
        )}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <FabNav />
    </div>
  );
}
