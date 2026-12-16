import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from './constants/routes.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import MainTemplate from './components/templates/MainTemplate.jsx';
import HomePage from './pages/HomePage.jsx';
import ChatPage from './pages/ChatPage.jsx';
// import LoginPage from './pages/LoginPage.jsx';  ← AuthTemplate을 쓰는 로그인 화면이 생기면 추가

export default function App() {
  return (
    <Routes>
      {/* <Route path={ROUTES.LOGIN} element={<LoginPage />} /> */}
      <Route element={<ProtectedRoute><MainTemplate /></ProtectedRoute>}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.CHAT} element={<ChatPage />} />
        {/* 휴가·비품·공지·승인 화면은 같은 MainTemplate 안에 추가 */}
      </Route>
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}