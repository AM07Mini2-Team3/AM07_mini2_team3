import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/global.css';

/**
 * 개발용 가짜 API(MSW). 개발 서버(npm run dev) + frontend/.env의 VITE_USE_MOCK=true일 때만 켭니다.
 * import.meta.env.DEV가 false인 배포 빌드에서는 이 import가 빠집니다.
 * 백엔드와 연결할 때는 VITE_USE_MOCK을 지우거나 false로 바꾸고 개발 서버를 다시 시작합니다.
 */
async function enableMockApi() {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCK !== 'true') return;
  const { startMockApi } = await import('./mocks/browser.js');
  await startMockApi();
}

enableMockApi().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
});
