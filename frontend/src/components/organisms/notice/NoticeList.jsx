import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes.js';
import { formatDate } from '../../../utils/dateFormat.js';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import EmptyState from '../../molecules/EmptyState.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import Pagination from '../../molecules/Pagination.jsx';
import SkeletonRows from '../common/SkeletonRows.jsx';

/**
 * 공지 목록 (고정 공지 배지 + 제목 + 등록일, 줄을 누르면 상세로 이동)
 * 데이터는 usePagedList 결과를 그대로 받습니다. 정렬(고정 먼저, 최신순)은 서버가 합니다.
 *
 * @param {object} props
 * @param {import('../../../services/noticeBoardService.js').Notice[]} props.items
 * @param {boolean} props.loading
 * @param {import('../../../types.js').ApiFailure | null} props.error
 * @param {number} props.page 0부터
 * @param {number} props.totalPages
 * @param {(page: number) => void} props.onPageChange
 * @param {() => void} props.onRetry
 * @param {import('react').ReactNode} [props.emptyAction] 공지가 없을 때 보여 줄 버튼 (관리자: 공지 작성)
 */
export default function NoticeList({ items, loading, error, page, totalPages, onPageChange, onRetry, emptyAction }) {
  if (error) {
    return (
      <div className="flex flex-col items-start gap-2">
        <ErrorMessage message={error.message} className="w-full" />
        <Button variant="ghost" size="sm" onClick={onRetry}>다시 시도</Button>
      </div>
    );
  }

  if (loading && !items.length) return <SkeletonRows rows={5} />;

  if (!items.length) {
    return <EmptyState title="등록된 공지가 없어요" description="새 공지가 올라오면 이곳에서 확인할 수 있어요." action={emptyAction} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col" aria-busy={loading || undefined}>
        {items.map((notice) => (
          <li key={notice.id} className="border-b border-border last:border-b-0">
            <Link
              to={ROUTES.NOTICE_DETAIL(notice.id)}
              className="group flex items-center gap-3 rounded-control px-2 py-3.5 text-fg hover:bg-surface-muted"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex min-w-0 items-center gap-2">
                  {notice.pinned && <Badge>고정</Badge>}
                  <span className="truncate text-body font-medium">{notice.title}</span>
                </span>
                <span className="text-caption text-fg-muted">{formatDate(notice.createdAt)}</span>
              </span>
              <ChevronRight size={18} className="flex-none text-fg-muted group-hover:text-primary" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <Pagination page={page} totalPages={totalPages} onChange={onPageChange} disabled={loading} />
    </div>
  );
}
