import { CHAT_TEXT } from '../../../constants/chat.js';
import { cn } from '../../../utils/cn.js';
import Icon from '../../atoms/Icon.jsx';
import Avatar from '../../atoms/Avatar.jsx';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import MarkdownContent from '../../molecules/MarkdownContent.jsx';

const AiAvatar = () => (
  <Avatar size="sm" shape="square"><Icon name="sparkle" size={16} strokeWidth={2} /></Avatar>
);

// 텍스트로만 렌더링합니다 (dangerouslySetInnerHTML 사용 금지, 줄바꿈은 whitespace-pre-wrap)
export default function MessageBubble({ message, onRetry }) {
  if (message.role === 'user') {
    return (
      <div className="max-w-[88%] self-end whitespace-pre-wrap rounded-card rounded-br-tag bg-primary px-4 py-3 text-button-lg leading-relaxed text-white [overflow-wrap:anywhere] md:max-w-[72%]">
        {message.text}
      </div>
    );
  }

  if (message.pending) {
    return (
      <div className="flex items-center gap-3 text-label text-fg-muted" role="status">
        <AiAvatar />
        <span>{CHAT_TEXT.loading}</span>
      </div>
    );
  }

  const hasSources = message.sources?.length > 0;

  return (
    <div className="flex max-w-[96%] gap-3 md:max-w-[82%]">
      <AiAvatar />
      <div className="flex min-w-0 flex-col items-start gap-2">
        {message.toolUsed && (
          <Badge className="gap-1.5 bg-approved-soft text-approved"><Icon name="db" size={12} strokeWidth={2} />내 데이터 조회 · {message.toolUsed}</Badge>
        )}
        {!message.toolUsed && hasSources && (
          <Badge className="gap-1.5"><Icon name="doc" size={12} strokeWidth={2} />사내 규정 검색</Badge>
        )}

        <div
          role={message.error ? 'alert' : undefined}
          className={cn(
            'min-w-0 max-w-full rounded-card rounded-tl-tag bg-surface-muted px-4 py-3 text-button-lg leading-relaxed [overflow-wrap:anywhere]',
            message.error && 'whitespace-pre-wrap bg-danger-soft text-danger',
          )}
        >
          {message.error ? message.text : <MarkdownContent>{message.text}</MarkdownContent>}
        </div>

        {message.error && (
          <Button variant="secondary" size="sm" className="rounded-full" onClick={() => onRetry(message)}>다시 보내기</Button>
        )}

        {hasSources && (
          <div className="flex flex-wrap items-center gap-2 text-caption text-fg-muted">
            <span>근거</span>
            {message.sources.map((s) => (
              <span key={s} className="inline-flex min-h-8 items-center rounded-button-sm border border-border-input px-2 font-medium text-primary-strong">{s}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}