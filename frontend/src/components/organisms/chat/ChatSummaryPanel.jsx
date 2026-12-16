import { useNavigate } from 'react-router-dom';
import { useAsync } from '../../../hooks/useAsync.js';
import { getMe } from '../../../services/employeeService.js';
import { getMyLeaves } from '../../../services/leaveService.js';
import { ROUTES } from '../../../constants/routes.js';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import Card from '../../atoms/Card.jsx';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';

const HOW = [
  { tag: '규정', badgeClass: '', text: '취업규칙 · 복리후생 · 비품 규정 문서를 찾아 근거 파일과 함께 답해요.' },
  { tag: '내 정보', badgeClass: 'bg-approved-soft text-approved', text: '잔여 연차, 휴가 · 비품 신청 상태는 로그인한 본인 것만 조회해요.' },
  { tag: '모름', badgeClass: 'bg-canceled-soft text-canceled', text: '문서에 없는 내용은 지어내지 않고 인사팀 문의를 안내해요.' },
];

export default function ChatSummaryPanel() {
  const navigate = useNavigate();
  const me = useAsync(getMe);
  const leaves = useAsync(() => getMyLeaves());

  const pendingCount = (leaves.data ?? []).filter((l) => l.status === REQUEST_STATUS.PENDING).length;
  const remaining = me.data?.remainingLeaveDays ?? (me.data ? me.data.totalLeaveDays - me.data.usedLeaveDays : null);

  return (
    <aside aria-label="내 요약" className="hidden min-w-0 flex-[1_1_260px] flex-col gap-5 md:flex">
      <Card>
        <CardHeader title="내 요약" />
        <div className="flex items-baseline justify-between">
          <span className="text-label text-fg-muted">잔여 연차</span>
          <span className="text-heading font-bold">{remaining != null ? `${remaining}일` : '–'}</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-label text-fg-muted">승인 대기</span>
          <span className="text-body font-semibold">{leaves.data ? `${pendingCount}건` : '–'}</span>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate(ROUTES.LEAVES)}>휴가 신청하기</Button>
      </Card>

      <Card>
        <CardHeader title="이렇게 답해요" />
        {HOW.map((h) => (
          <div key={h.tag} className="flex items-start gap-3 text-label leading-normal text-fg">
            <Badge className={`flex-none ${h.badgeClass}`}>{h.tag}</Badge>
            <span>{h.text}</span>
          </div>
        ))}
      </Card>
    </aside>
  );
}