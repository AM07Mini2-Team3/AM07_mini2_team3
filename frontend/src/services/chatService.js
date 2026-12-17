import { postData } from './http.js';

// 요청: { question }  (백엔드 ChatRequest 필드. 직원 ID는 보내지 않고 서버가 JWT에서 꺼냅니다)
// 응답: { answer } (+ 서버가 주면 sources, toolUsed)
export async function askChat(question) {
  const body = (await postData('/chat', { question }, { timeout: 60000 })) ?? {};
  return {
    answer: body.answer ?? '',
    sources: (body.sources ?? []).map((s) => (typeof s === 'string' ? s : s.name ?? s.source)),
    toolUsed: body.toolUsed ?? null,
  };
}