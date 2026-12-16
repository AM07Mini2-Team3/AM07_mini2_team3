import { Route, Routes } from 'react-router-dom';
import { ROUTES } from './constants/routes.js';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import { GuestRoute, ProtectedRoute } from './routes/AuthGate.jsx';

/* 라우트 정의. 주소는 constants/routes.js, 보호 방식은 routes/AuthGate.jsx */
export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path={ROUTES.HOME} element={<p className="p-8 text-body text-fg-secondary">메인 화면 준비 중입니다.</p>} />
        <Route path="*" element={<p className="p-8 text-body text-fg-secondary">페이지를 찾을 수 없습니다.</p>} />
      </Route>
    </Routes>
  );
}
