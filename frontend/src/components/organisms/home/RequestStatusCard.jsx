import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes.js';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import Card from '../../atoms/Card.jsx';
import Badge from '../../atoms/Badge.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';
import StatusBadge from '../../molecules/StatusBadge.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import { getErrorMessage } from '../../../services/apiError.js';
import DataTable from '../common/DataTable.jsx';
import SkeletonRows from '../common/SkeletonRows.jsx';

const columns = [
  { key: 'title', header: '신청 내용', width: '36%', rowHeader: true },
  {
    key: 'type', header: '유형', width: '14%',
    render: (r) => <Badge tone={r.kind === 'leave' ? 'primary' : 'neutral'}>{r.typeLabel}</Badge>,
  },
  { key: 'period', header: '기간 · 신청일', width: '24%' },
  {
    key: 'status', header: '상태', width: '26%', align: 'right',
    render: (r) => (
      <div className="flex justify-end">
        <StatusBadge status={r.status} reason={r.status === REQUEST_STATUS.REJECTED && r.rejectReason ? `반려 사유: ${r.rejectReason}` : undefined} />
      </div>
    ),
  },
];

export default function RequestStatusCard({ loading, error, onRetry, pending, recent }) {
  return (
    <Card>
      <CardHeader
        icon="list"
        title="내 신청 현황"
        action={<Link to={ROUTES.LEAVES} className="text-label font-medium text-primary hover:text-primary-strong">전체 보기</Link>}
      />

      {loading && <SkeletonRows rows={5} />}
      {error && (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={getErrorMessage(error)} className="w-full" />
          <button type="button" onClick={onRetry} className="text-label font-medium text-primary hover:text-primary-strong">다시 시도</button>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-label text-fg-muted">
              <StatusBadge status={REQUEST_STATUS.PENDING} />{pending.length}건
            </div>
            <DataTable columns={columns} rows={pending} rowKey="key" emptyTitle="대기 중인 신청이 없어요." />
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-label text-fg-muted">
              <Badge>최근 처리</Badge>{recent.length}건
            </div>
            <DataTable columns={columns} rows={recent} rowKey="key" emptyTitle="처리된 신청이 아직 없어요." />
          </section>

          <Link to={ROUTES.LEAVES} className="inline-flex min-h-10 items-center self-start text-body font-medium text-primary hover:text-primary-strong">+ 새 신청</Link>
        </>
      )}
    </Card>
  );
}