import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import SplashScreen from '../components/molecules/SplashScreen.jsx';
import { CALLBACK_PARAM, ROUTES, loginPath } from '../constants/routes.js';
import { logout } from '../services/authService.js';
import { refreshTokens } from '../services/client.js';
import { isAdmin, isLoggedIn, needsRefresh, useAuthStore } from '../store/authStore.js';
import { safeCallbackPath } from '../utils/safeRedirect.js';

/* Access Token 만료 1분 전에 미리 재발급 */
const REFRESH_BEFORE_MS = 60 * 1000;
/* 재발급이 일시적으로 실패(5xx·네트워크)하면 이 간격으로 다시 시도 */
const RETRY_MS = 15 * 1000;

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
 * 일시적으로 실패하면(5xx·네트워크) 로그인 상태는 유지하고 15초마다 다시 시도합니다.
 * 이때 Access Token이 이미 만료됐으면 화면 대신 안내를 보여 줘서, 만료된 토큰으로 요청하지 않게 합니다.
 */
export function ProtectedRoute({ children }) {
  const location = useLocation();
  const loggedIn = useAuthStore(isLoggedIn);
  const expired = useAuthStore(needsRefresh);
  const adminDemo = useAuthStore((s) => s.employee?.adminDemo);
  const expiresAt = useAuthStore((s) => s.expiresAt);
  const [failures, setFailures] = useState(0); // 연속으로 일시 실패한 횟수
  const [retrying, setRetrying] = useState(false);
  const [, setExpiryTick] = useState(0);

  const tryRefresh = () =>
    refreshTokens().then(
      () => setFailures(0),
      () => setFailures((n) => n + 1),
    );

  useEffect(() => {
    if (!loggedIn || adminDemo) return undefined;
    // 실패한 뒤면 15초 뒤, 아니면 만료 1분 전(이미 만료됐으면 바로) 재발급
    const delay = failures > 0 ? RETRY_MS : Math.max(0, (expiresAt ?? 0) - Date.now() - REFRESH_BEFORE_MS);
    const timer = setTimeout(tryRefresh, delay);
    return () => clearTimeout(timer);
  }, [loggedIn, expiresAt, failures, adminDemo]);

  // 시간이 지나는 것만으로는 다시 그려지지 않으므로, 만료 시각에 한 번 다시 그려서
  // 재발급이 실패한 채 만료되면 화면 대신 안내로 바꿉니다.
  useEffect(() => {
    if (!loggedIn || expired) return undefined;
    const sessionId = useAuthStore.getState().sessionId;
    const timer = setTimeout(() => {
      const current = useAuthStore.getState();
      if (current.sessionId !== sessionId) return;
      if (current.employee?.adminDemo) current.logout();
      else setExpiryTick((n) => n + 1);
    }, Math.max(0, (expiresAt ?? 0) - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [loggedIn, expired, expiresAt]);

  async function handleRetry() {
    setRetrying(true);
    await tryRefresh();
    setRetrying(false);
  }

  if (!loggedIn) return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  // 첫 로딩 화면(index.html)과 같은 모양으로 이어서 보여 줍니다.
  if (expired && failures === 0) return <SplashScreen label="로그인 상태 확인 중" />;
  if (expired) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <ErrorMessage message="로그인 상태를 확인하지 못했어요. 연결이 돌아오면 자동으로 다시 시도합니다." />
          <Button block loading={retrying} onClick={handleRetry}>지금 다시 시도</Button>
          <Button variant="ghost" block onClick={logout}>다시 로그인하기</Button>
        </div>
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
