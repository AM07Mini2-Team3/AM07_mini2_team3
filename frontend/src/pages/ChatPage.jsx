import DocumentPanel from './DocumentPanel.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore.js';
import { askChat } from '../services/chatService.js';
import { getErrorMessage } from '../services/apiError.js';
import { CHAT_MAX_LENGTH, CHAT_TEXT } from '../constants/chat.js';
import { ROUTES } from '../constants/routes.js';
import Card from '../components/atoms/Card.jsx';
import Button from '../components/atoms/Button.jsx';
import ChatWindow from '../components/organisms/chat/ChatWindow.jsx';
import ChatInput from '../components/organisms/chat/ChatInput.jsx';
import ExampleQuestions from '../components/organisms/chat/ExampleQuestions.jsx';
import ChatSummaryPanel from '../components/organisms/chat/ChatSummaryPanel.jsx';

let seq = 0;
const uid = () => `m${Date.now()}-${seq++}`;

export default function ChatPage() {
  const name = useAuthStore((s) => s.employee?.name);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false); // 응답 중 중복 전송 방지

  const send = useCallback(async (raw, retryId) => {
    const text = raw.trim();
    if (!text || text.length > CHAT_MAX_LENGTH || busy.current) return;
    busy.current = true;
    setLoading(true);

    const aiId = retryId ?? uid();
    setMessages((prev) =>
      retryId
        ? prev.map((m) => (m.id === retryId ? { id: retryId, role: 'ai', pending: true } : m))
        : [...prev, { id: uid(), role: 'user', text }, { id: aiId, role: 'ai', pending: true }],
    );

    try {
      const res = await askChat(text);
      setMessages((prev) =>
        prev.map((m) => (m.id === aiId ? { id: aiId, role: 'ai', text: res.answer || CHAT_TEXT.emptyAnswer, sources: res.sources, toolUsed: res.toolUsed } : m)),
      );
    } catch (err) {
      // 400/502 등: AI 말풍선 자리에 오류를 보여 주고 다시 보낼 수 있게 둡니다
      setMessages((prev) => prev.map((m) => (m.id === aiId ? { id: aiId, role: 'ai', error: true, text: getErrorMessage(err), retryText: text } : m)));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  // 홈에서 추천 질문을 눌러 들어온 경우 바로 질문
  const location = useLocation();
  const navigate = useNavigate();
  const handled = useRef(false);
  useEffect(() => {
    const q = location.state?.question;
    if (q && !handled.current) {
      handled.current = true;
      navigate(ROUTES.CHAT, { replace: true, state: null });
      send(q);
    }
  }, [location.state, navigate, send]);

  const retry = (m) => send(m.retryText, m.id);
  const reset = () => {
    if (!busy.current) setMessages([]);
  };

  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card
        aria-label="대화"
        className="h-[calc(100dvh-180px)] min-h-[480px] min-w-0 flex-[3_1_520px] gap-0 p-0 md:h-[calc(100dvh-120px)] md:min-h-[520px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-[18px] md:px-[22px]">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-heading font-bold">AI 도우미</h1>
            <span className="text-label text-fg-muted">사내 규정과 내 신청 현황을 물어보세요</span>
          </div>
          <DocumentPanel />
          <Button variant="secondary" size="sm" className="rounded-full" onClick={reset} disabled={loading || messages.length === 0}>새 대화</Button>
        </div>

        <ChatWindow messages={messages} name={name} onRetry={retry} />

        <div className="flex flex-col gap-3 px-4 pb-4 md:px-[22px] md:pb-[22px]">
          <ExampleQuestions onPick={send} disabled={loading} />
          <ChatInput onSend={send} disabled={loading} />
        </div>
      </Card>

      <ChatSummaryPanel />
    </div>
  );
}