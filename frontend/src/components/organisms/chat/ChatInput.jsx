import { useState } from 'react';
import { CHAT_MAX_LENGTH, CHAT_TEXT } from '../../../constants/chat.js';
import { cn } from '../../../utils/cn.js';
import Icon from '../../atoms/Icon.jsx';
import Button from '../../atoms/Button.jsx';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');
  const canSend = text.trim().length > 0 && !disabled;

  const submit = () => {
    if (!canSend) return;
    onSend(text);
    setText('');
  };

  const handleKeyDown = (e) => {
    // 한글 조합 중 Enter는 무시 (마지막 글자 중복 전송 방지)
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex items-end gap-3 rounded-card border-[1.5px] border-border-input bg-surface py-3 pl-4 pr-3 focus-within:border-primary">
      <label htmlFor="chat-input" className="sr-only">질문 입력</label>
      <textarea
        id="chat-input"
        rows={2}
        maxLength={CHAT_MAX_LENGTH}
        value={text}
        placeholder={CHAT_TEXT.placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        className="max-h-36 min-w-0 flex-1 resize-none bg-transparent text-button-lg leading-normal text-fg outline-none placeholder:text-fg-muted"
      />
      <div className="flex items-center gap-3">
        <span className={cn('whitespace-nowrap text-caption text-fg-muted', text.length >= CHAT_MAX_LENGTH && 'font-semibold text-danger')}>
          {text.length} / {CHAT_MAX_LENGTH}
        </span>
        <Button className="w-11 px-0" aria-label="보내기" disabled={!canSend} onClick={submit}>
          <Icon name="send" strokeWidth={2} />
        </Button>
      </div>
    </div>
  );
}