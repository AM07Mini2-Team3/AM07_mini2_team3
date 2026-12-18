import Card from '../../atoms/Card.jsx';
import Badge from '../../atoms/Badge.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';

const STEPS = [
  '문서 종류를 고르세요.',
  '업무 메모를 입력하세요. 핵심만 적어도 돼요.',
  '초안 생성을 누르면 AI가 문서 초안을 만들어요.',
  '내용을 검토하고 수정한 뒤 TXT · MD · PDF로 저장하세요.',
];

const NOTES = [
  { tag: '전송', badgeClass: '', text: '메모는 OpenAI로 전송돼요. 개인정보와 기밀은 제외해 주세요.' },
  { tag: '검토', badgeClass: 'bg-approved-soft text-approved', text: '날짜 · 수치 · 일정 · 문의처는 원문과 대조해 확인해 주세요.' },
  { tag: '보관', badgeClass: 'bg-canceled-soft text-canceled', text: '초안은 DB에 저장되지 않아요. 페이지를 떠나기 전에 저장해 주세요.' },
];

export default function DocumentGuidePanel() {
  return (
    <aside aria-label="작성 안내" className="flex min-w-0 flex-[1_1_280px] flex-col gap-5">
      <Card>
        <CardHeader icon="list" title="작성 순서" />
        <ol className="flex flex-col gap-3">
          {STEPS.map((text, i) => (
            <li key={text} className="flex items-start gap-3 text-label leading-normal text-fg">
              <span className="grid size-6 flex-none place-items-center rounded-full bg-primary-soft text-caption font-semibold text-primary-strong">
                {i + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card>
        <CardHeader title="저장 전에 확인하세요" />
        {NOTES.map((n) => (
          <div key={n.tag} className="flex items-start gap-3 text-label leading-normal text-fg">
            <Badge className={`flex-none ${n.badgeClass}`}>{n.tag}</Badge>
            <span>{n.text}</span>
          </div>
        ))}
      </Card>
    </aside>
  );
}