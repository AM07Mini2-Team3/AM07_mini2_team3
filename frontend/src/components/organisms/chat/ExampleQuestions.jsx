import { CHAT_EXAMPLES } from '../../../constants/chat.js';
import Button from '../../atoms/Button.jsx';

export default function ExampleQuestions({ onPick, disabled }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CHAT_EXAMPLES.map((q) => (
        <Button key={q} variant="secondary" size="sm" className="rounded-full" disabled={disabled} onClick={() => onPick(q)}>
          {q}
        </Button>
      ))}
    </div>
  );
}