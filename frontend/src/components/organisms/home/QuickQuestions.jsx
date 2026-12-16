import { useNavigate } from 'react-router-dom';
import { HOME_QUICK_QUESTIONS } from '../../../constants/chat.js';
import { ROUTES } from '../../../constants/routes.js';
import Card from '../../atoms/Card.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';

export default function QuickQuestions() {
  const navigate = useNavigate();
  return (
    <Card>
      <CardHeader icon="sparkle" title="AI 도우미에게 물어보세요" />
      <div className="flex flex-col">
        {HOME_QUICK_QUESTIONS.map((q) => (
          <button
            key={q.text}
            type="button"
            onClick={() => navigate(ROUTES.CHAT, { state: { question: q.text } })}
            className="group flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 border-b border-border py-2 text-left last:border-b-0"
          >
            <span className="flex flex-col gap-0.5">
              <span className="text-body font-medium group-hover:text-primary-strong">{q.text}</span>
              <span className="text-caption text-fg-muted">{q.hint}</span>
            </span>
            <span className="text-primary" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
    </Card>
  );
}