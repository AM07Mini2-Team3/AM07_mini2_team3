import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes.js';
import Card from '../../atoms/Card.jsx';
import Badge from '../../atoms/Badge.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import EmptyState from '../../molecules/EmptyState.jsx';
import { getErrorMessage } from '../../../services/apiError.js';
import SkeletonRows from '../common/SkeletonRows.jsx';

const md = (iso) => (iso ? iso.slice(5, 10).replace('-', '.') : '');

export default function NoticePreview({ notices, loading, error, onRetry }) {
  return (
    <Card>
      <CardHeader
        icon="notice"
        title="공지사항"
        action={<Link to={ROUTES.NOTICES} className="text-label font-medium text-primary hover:text-primary-strong">더 보기</Link>}
      />
      {loading && <SkeletonRows rows={3} />}
      {error && (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={getErrorMessage(error)} className="w-full" />
          <button type="button" onClick={onRetry} className="text-label font-medium text-primary hover:text-primary-strong">다시 시도</button>
        </div>
      )}
      {notices && !notices.length && <EmptyState title="등록된 공지가 없어요." className="py-4" />}

      <div className="flex flex-col">
        {notices?.map((n) => (
          <Link key={n.id} to={ROUTES.NOTICE_DETAIL(n.id)} className="flex flex-col gap-1 border-b border-border py-3 text-fg last:border-b-0 hover:text-fg">
            <span className="flex items-center gap-2 text-body font-medium">
              {n.pinned && <Badge>고정</Badge>}
              {n.title}
            </span>
            <span className="text-caption text-fg-muted">{[n.authorName ?? n.writerName, md(n.createdAt)].filter(Boolean).join(' · ')}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}