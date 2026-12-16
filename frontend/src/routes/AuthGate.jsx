import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Spinner from '../components/atoms/Spinner.jsx';
import { CALLBACK_PARAM, ROUTES, loginPath } from '../constants/routes.js';
import { refreshTokens } from '../services/client.js';
import { isAdmin, isLoggedIn, needsRefresh, useAuthStore } from '../store/authStore.js';
import { safeCallbackPath } from '../utils/safeRedirect.js';

/* Access Token 만료 1분 전에 미리 재발급 */
const REFRESH_BEFORE_MS = 60 * 1000;

/*
 * 라우트 보호 (주소는 constants/routes.js)
 * children을 주면 그것을, 없으면 <Outlet />을 보여 주므로 레이아웃 라우트로도 씁니다.
 * 예: <Route element={<ProtectedRoute />}><Route path={ROUTES.HOME} element={<HomePage />} /></Route>
 */

/*
 * 로그인 필요. 아니면 로그인 화면으로 보내고, 로그인 후 원래 주소로 돌아오게 합니다.
 * Access Token은 화면을 보여 주기 전(이미 만료됐으면)과 만료 1분 전에 미리 재발급합니다.
 * services/client.js를 쓰지 않는 화면(api.js)도 만료된 토큰으로 요청하지 않게 하려는 것입니다.
 * 재발급이 거부되면 client.js가 로그아웃하고, 여기서 로그인 화면(callbackUrl 유지)으로 보냅니다.
 */
export function ProtectedRoute({ children }) {
  const location = useLocation();
  const loggedIn = useAuthStore(isLoggedIn);
  const expired = useAuthStore(needsRefresh);
  const expiresAt = useAuthStore((s) => s.expiresAt);
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    if (!loggedIn) return undefined;
    // 이미 만료됐으면 바로, 아니면 만료 1분 전에 재발급. 실패(네트워크 등)하면 화면은 보여 주고 요청 때 다시 시도
    const delay = Math.max(0, (expiresAt ?? 0) - Date.now() - REFRESH_BEFORE_MS);
    const timer = setTimeout(() => {
      refreshTokens().then(
        () => setRefreshFailed(false),
        () => setRefreshFailed(true),
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [loggedIn, expiresAt]);

  if (!loggedIn) return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  if (expired && !refreshFailed) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label="로그인 상태 확인 중" />
      </div>
    );
  }
  return children ?? <Outlet />;
}

/* 로그인 전 전용(로그인·계정 등록). 이미 로그인했으면 돌아갈 곳으로 보냅니다. */
export function GuestRoute({ children }) {
  const location = useLocation();
  const loggedIn = useAuthStore(isLoggedIn);

  if (loggedIn) {
    const callbackUrl = new URLSearchParams(location.search).get(CALLBACK_PARAM);
    return <Navigate to={safeCallbackPath(callbackUrl)} replace />;
  }
  return children ?? <Outlet />;
}

/* 관리자 전용. ProtectedRoute 안에서 씁니다. 화면만 가리며 실제 권한 검사는 Backend가 합니다. */
export function AdminRoute({ children }) {
  const admin = useAuthStore(isAdmin);

  if (!admin) return <Navigate to={ROUTES.HOME} replace />;
  return children ?? <Outlet />;
}
