import { postData } from './http.js';

// 요청: { message }  (직원 ID는 보내지 않습니다. 서버가 JWT에서 꺼냅니다)
export async function askChat(message) {
  const body = (await postData('/chat', { message }, { timeout: 60000 })) ?? {};
  return {
    answer: body.answer ?? '',
    sources: (body.sources ?? []).map((s) => (typeof s === 'string' ? s : s.name ?? s.source)),
    toolUsed: body.toolUsed ?? null,
  };
}