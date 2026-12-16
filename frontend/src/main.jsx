//임시 로그인-커밋 전 지우기!
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/global.css';
import { useAuthStore } from './store/authStore.js';

// ⚠ 임시: 로그인 화면 완성되면 삭제
useAuthStore.getState().login('dev-token', {
  id: 1, name: '김사원', role: 'ADMIN', departmentName: '개발팀', position: '사원',
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
