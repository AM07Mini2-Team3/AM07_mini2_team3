import { useEffect, useRef } from 'react';
import Icon from '../../atoms/Icon.jsx';
import MessageBubble from './MessageBubble.jsx';

export default function ChatWindow({ messages, name, onRetry }) {
  const endRef = useRef(null);

  // 새 메시지가 오면 아래로 스크롤
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-6 md:px-[22px]" role="log" aria-live="polite" aria-label="대화 내용">
      {messages.length === 0 && (
        <div className="m-auto flex max-w-[420px] flex-col items-center gap-3 text-center text-body leading-relaxed text-fg">
          <div className="grid size-12 place-items-center rounded-card bg-primary-soft text-primary"><Icon name="sparkle" size={24} /></div>
          <strong className="text-section">{name ? `${name}님, ` : ''}무엇이 궁금하세요?</strong>
          <span>사내 규정이나 복리후생은 문서를 찾아서, 내 연차와 신청 상태는 직접 조회해서 알려 드려요.</span>
        </div>
      )}
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} onRetry={onRetry} />
      ))}
      <div ref={endRef} />
    </div>
  );
}