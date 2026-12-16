import api from './api.js';

// 요청: { message }
// 예상 응답: { answer, sources?: ["취업규칙.md"], toolUsed?: "휴가 잔여일" }
// sources / toolUsed 는 있을 때만 배지로 보여줍니다 (AI 담당과 응답 형식을 맞춰 주세요)
export async function askChat(message) {
  const { data } = await api.post('/chat', { question: message });
  const sources = (data.sources ?? data.documents ?? []).map((s) => (typeof s === 'string' ? s : s.name ?? s.source));
  return {
    answer: data.answer ?? data.message ?? data.content ?? '',
    sources,
    toolUsed: data.toolUsed ?? data.tool ?? null,
  };
}