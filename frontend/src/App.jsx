import { Navigate, Route, Routes } from 'react-router-dom';
import MainTemplate from './components/templates/MainTemplate.jsx';
import { ROUTES } from './constants/routes.js';
import ChatPage from './pages/ChatPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LeavePage from './pages/LeavePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import SupplyPage from './pages/SupplyPage.jsx';
import { GuestRoute, ProtectedRoute } from './routes/AuthGate.jsx';

/* 라우트 정의. 주소는 constants/routes.js, 보호 방식은 routes/AuthGate.jsx */
export default function App() {
  return (
    <Routes>
      {/* 로그인 전 전용 (로그인한 사람은 돌아갈 곳으로 이동) */}
      <Route element={<GuestRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
      </Route>

      {/* 로그인 필요 (안 했으면 /login?callbackUrl=원래 주소) + 사이드바 레이아웃 */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainTemplate />}>
          <Route path={ROUTES.HOME} element={<HomePage />} />
          <Route path={ROUTES.CHAT} element={<ChatPage />} />
          <Route path={ROUTES.LEAVES} element={<LeavePage />} />
          <Route path={ROUTES.SUPPLIES} element={<SupplyPage />} />
          {/* 비품·공지·승인 화면은 같은 MainTemplate 안에 추가 */}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}
