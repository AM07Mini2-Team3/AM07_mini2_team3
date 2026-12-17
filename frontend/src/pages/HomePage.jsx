import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore.js';
import { useAsync } from '../hooks/useAsync.js';
import { getMe } from '../services/employeeService.js';
import { getMyLeaves, getMyPendingLeaves } from '../services/leaveService.js';
import { getMySupplies, getMyPendingSupplies } from '../services/supplyService.js';
import { getNotices } from '../services/noticeService.js';
import { normalizeLeave, splitRequests } from '../utils/requests.js';
import { ROUTES } from '../constants/routes.js';
import Button from '../components/atoms/Button.jsx';
import Icon from '../components/atoms/Icon.jsx';
import RequestStatusCard from '../components/organisms/home/RequestStatusCard.jsx';
import QuickQuestions from '../components/organisms/home/QuickQuestions.jsx';
import LeaveBalanceCard from '../components/organisms/home/LeaveBalanceCard.jsx';
import WeekCard from '../components/organisms/home/WeekCard.jsx';
import NoticePreview from '../components/organisms/home/NoticePreview.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  const name = useAuthStore((s) => s.employee?.name);

  const me = useAsync(getMe);
  // 대기 신청은 모든 페이지를, 최근 처리는 최신 첫 페이지를 사용
  const requests = useAsync(() =>
    Promise.all([getMyPendingLeaves(), getMyPendingSupplies(), getMyLeaves(), getMySupplies()]),
  );
  const notices = useAsync(() => getNotices({ page: 0, size: 3 }));

  const { pending, recent, pendingDays } = useMemo(() => {
    const [pendingLeaves = [], pendingSupplies = [], recentLeaves = [], recentSupplies = []] = requests.data ?? [];
    return {
      pending: splitRequests(pendingLeaves, pendingSupplies).pending,
      recent: splitRequests(recentLeaves, recentSupplies).recent,
      pendingDays: pendingLeaves.reduce((sum, l) => sum + normalizeLeave(l).days, 0),
    };
  }, [requests.data]);

  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });

  return (
    <main className="flex flex-col gap-6 px-1 pb-20 pt-2 md:px-2 md:pt-5">
      <header className="flex flex-col gap-4">
        <span className="text-body text-fg-muted">{today}</span>
        <div>
          <h1 className="text-page-title font-bold leading-tight tracking-tight md:text-hero">안녕하세요, {me.data?.name ?? name ?? ''}님</h1>
          <p className="mt-1 text-heading font-semibold leading-snug tracking-tight text-primary md:text-hero-sub">오늘은 무엇을 도와드릴까요?</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button className="rounded-full" onClick={() => navigate(ROUTES.CHAT)}><Icon name="sparkle" size={16} strokeWidth={2} />AI에게 묻기</Button>
          <Button variant="secondary" className="rounded-full" onClick={() => navigate(ROUTES.LEAVES)}>휴가 신청</Button>
          <Button variant="secondary" className="rounded-full" onClick={() => navigate(ROUTES.SUPPLIES)}>비품 신청</Button>
          <Button variant="secondary" className="rounded-full" onClick={() => navigate(ROUTES.NOTICES)}>공지 확인</Button>
        </div>
      </header>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[3_1_480px] flex-col gap-5">
          <RequestStatusCard loading={requests.loading} error={requests.error} onRetry={requests.reload} pending={pending} recent={recent} />
          <QuickQuestions />
        </div>
        <div className="flex min-w-0 flex-[2_1_340px] flex-col gap-5">
          <LeaveBalanceCard me={me.data} loading={me.loading} error={me.error} onRetry={me.reload} pendingDays={pendingDays} />
          <WeekCard />
          <NoticePreview notices={notices.data} loading={notices.loading} error={notices.error} onRetry={notices.reload} />
        </div>
      </div>
    </main>
  );
}