import { WEEKDAY_KO } from '../../../constants/date.js';
import { cn } from '../../../utils/cn.js';
import Card from '../../atoms/Card.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';

// 오늘 기준 이번 주(월~일)
function getWeek(today = new Date()) {
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { name: WEEKDAY_KO[d.getDay()], num: d.getDate(), isToday: d.toDateString() === today.toDateString(), weekend: [0, 6].includes(d.getDay()) };
  });
}

export default function WeekCard() {
  return (
    <Card>
      <CardHeader icon="calendar" title="이번 주" action={<span className="text-label text-fg">{new Date().getMonth() + 1}월</span>} />
      <div className="grid grid-cols-7 gap-1 text-center">
        {getWeek().map((d) => (
          <div
            key={d.num}
            aria-current={d.isToday ? 'date' : undefined}
            className={cn('flex flex-col gap-1 rounded-control py-2', d.isToday && 'bg-primary text-white')}
          >
            <span className={cn('text-caption', d.isToday ? 'text-white' : 'text-fg-muted')}>{d.name}</span>
            <span className={cn('text-section font-semibold', d.weekend && !d.isToday && 'text-fg-muted')}>{d.num}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}