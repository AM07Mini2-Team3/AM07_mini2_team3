import Card from '../../atoms/Card.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import { getErrorMessage } from '../../../services/apiError.js';
import SkeletonRows from '../common/SkeletonRows.jsx';

const fmt = (n) => (Number.isInteger(n) ? n : n.toFixed(1));

function Stat({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-control bg-surface-muted p-3">
      <span className="text-caption text-fg-muted">{label}</span>
      <span className="text-section font-semibold">{fmt(value)}일</span>
    </div>
  );
}

export default function LeaveBalanceCard({ me, loading, error, onRetry, pendingDays = 0 }) {
    const total = me?.totalLeave ?? 0;
    const used = me?.usedLeave ?? 0;
    const remaining = me?.remainingLeave ?? total - used;
    const pct = (n) => (total > 0 ? Math.min(100, (n / total) * 100) : 0);

  return (
    <Card>
      <CardHeader icon="clock" title="잔여 연차" action={<span className="text-caption text-fg-muted">{new Date().getFullYear()}년 기준</span>} />
      {loading && <SkeletonRows rows={4} />}
      {error && (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={getErrorMessage(error)} className="w-full" />
          <button type="button" onClick={onRetry} className="text-label font-medium text-primary hover:text-primary-strong">다시 시도</button>
        </div>
      )}

      {me && (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-stat font-bold leading-none tracking-tight">{fmt(remaining)}</span>
            <span className="text-section text-fg">일 남음</span>
          </div>
          <div
            className="flex h-3 overflow-hidden rounded-full bg-border"
            role="img"
            aria-label={`총 ${fmt(total)}일 중 사용 ${fmt(used)}일, 승인 대기 ${fmt(pendingDays)}일`}
          >
            <div className="bg-primary" style={{ width: `${pct(used)}%` }} />
            <div className="bg-primary-light" style={{ width: `${pct(pendingDays)}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="총 부여" value={total} />
            <Stat label="사용" value={used} />
            <Stat label="승인 대기" value={pendingDays} />
          </div>
          {pendingDays > 0 && <p className="text-label leading-normal text-fg-muted">대기 중인 휴가가 승인되면 {fmt(remaining - pendingDays)}일이 남아요.</p>}
        </>
      )}
    </Card>
  );
}