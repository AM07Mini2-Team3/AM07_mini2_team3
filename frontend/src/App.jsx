import { Navigate, Route, Routes } from 'react-router-dom';
import MainTemplate from './components/templates/MainTemplate.jsx';
import { ROUTES } from './constants/routes.js';
import AdminApprovalPage from './pages/AdminApprovalPage.jsx';
import AdminDocumentsPage from './pages/AdminDocumentsPage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import DemoLoginPage from './pages/DemoLoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LeavePage from './pages/LeavePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NoticeFormPage from './pages/NoticeFormPage.jsx';
import DocumentAutomationPage from './pages/DocumentAutomationPage.jsx';
import NoticePage from './pages/NoticePage.jsx';
import PresentationPage from './pages/PresentationPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import SupplyPage from './pages/SupplyPage.jsx';
import { AdminRoute, GuestRoute, ProtectedRoute } from './routes/AuthGate.jsx';

/* 라우트 정의. 주소는 constants/routes.js, 보호 방식은 routes/AuthGate.jsx */
export default function App() {
  return (
    <Routes>
      {/* 로그인 전 전용 (로그인한 사람은 돌아갈 곳으로 이동) */}
      <Route element={<GuestRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
      </Route>

      {/* 시연용 링크: 로그인 여부와 상관없이 데모 직원 계정으로 바로 로그인 */}
      <Route path={ROUTES.ADMIN_DEMO} element={<DemoLoginPage key="admin" admin />} />
      <Route path={ROUTES.DEMO} element={<DemoLoginPage />} />

      {/* 로그인 필요 (안 했으면 /login?callbackUrl=원래 주소) + 사이드바 레이아웃 */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainTemplate />}>
          <Route path={ROUTES.HOME} element={<HomePage />} />
          <Route path={ROUTES.CHAT} element={<ChatPage />} />
          <Route path={ROUTES.DOCUMENTS} element={<DocumentAutomationPage />} />
          <Route path={ROUTES.LEAVES} element={<LeavePage />} />
          <Route path={ROUTES.SUPPLIES} element={<SupplyPage />} />
          {/* 목록과 상세가 한 화면 (같은 컴포넌트라 공지를 바꿔도 목록 페이지 유지) */}
          <Route path={ROUTES.NOTICES} element={<NoticePage />} />
          <Route path={ROUTES.NOTICE_DETAIL(':noticeId')} element={<NoticePage />} />
          {/* 관리자 전용 (화면만 가림, 권한 검사는 Backend) */}
          <Route element={<AdminRoute />}>
            <Route path={ROUTES.NOTICE_NEW} element={<NoticeFormPage />} />
            <Route path={ROUTES.NOTICE_EDIT(':noticeId')} element={<NoticeFormPage />} />
            <Route path={ROUTES.ADMIN_APPROVALS} element={<AdminApprovalPage />} />
            <Route path={ROUTES.ADMIN_DOCUMENTS} element={<AdminDocumentsPage />} />
          </Route>
        </Route>
        {/* 발표 자료: 관리자 전용, 사이드바 없이 화면 전체 */}
        <Route element={<AdminRoute />}>
          <Route path={ROUTES.PRESENT} element={<PresentationPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}
