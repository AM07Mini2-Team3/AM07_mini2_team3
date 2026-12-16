import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { CALLBACK_PARAM, ROUTES, loginPath } from '../constants/routes.js';
import { isAdmin, isLoggedIn, useAuthStore } from '../store/authStore.js';
import { safeCallbackPath } from '../utils/safeRedirect.js';

/*
 * 라우트 보호 (주소는 constants/routes.js)
 * children을 주면 그것을, 없으면 <Outlet />을 보여 주므로 레이아웃 라우트로도 씁니다.
 * 예: <Route element={<ProtectedRoute />}><Route path={ROUTES.HOME} element={<HomePage />} /></Route>
 */

/* 로그인 필요. 아니면 로그인 화면으로 보내고, 로그인 후 원래 주소로 돌아오게 합니다. */
export function ProtectedRoute({ children }) {
  const location = useLocation();
  const loggedIn = useAuthStore(isLoggedIn);

  if (!loggedIn) return <Navigate to={loginPath(location.pathname + location.search)} replace />;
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
