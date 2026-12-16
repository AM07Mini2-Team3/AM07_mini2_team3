import { setupWorker } from 'msw/browser';
import { handlers } from './handlers.js';

/**
 * 개발용 가짜 API 실행
 * main.jsx에서 개발 서버이고 VITE_USE_MOCK=true일 때만 불러옵니다. 배포 빌드에는 포함되지 않습니다.
 * 가짜로 만들지 않은 요청(화면 파일, 챗봇 등)은 그대로 실제 서버로 보냅니다.
 */
export const worker = setupWorker(...handlers);

export function startMockApi() {
  return worker.start({ onUnhandledRequest: 'bypass', quiet: true });
}
