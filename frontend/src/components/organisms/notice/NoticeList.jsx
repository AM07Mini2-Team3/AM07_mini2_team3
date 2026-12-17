import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes.js';
import { cn } from '../../../utils/cn.js';
import { formatDate } from '../../../utils/dateFormat.js';
import Button from '../../atoms/Button.jsx';
import Icon from '../../atoms/Icon.jsx';
import EmptyState from '../../molecules/EmptyState.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import Pagination from '../../molecules/Pagination.jsx';
import SkeletonRows from '../common/SkeletonRows.jsx';

/**
 * 공지 목록 (공지 화면 왼쪽). 고정 공지와 최근 공지를 나눠 보여 주고, 고른 공지(selectedId)를 강조합니다.
 * 데이터는 usePagedList 결과를 그대로 받습니다. 정렬(고정 먼저, 최신순)은 서버가 합니다.
 *
 * @param {object} props
 * @param {import('../../../services/noticeBoardService.js').Notice[]} props.items
 * @param {number} props.totalElements
 * @param {number | null} [props.selectedId]
 * @param {boolean} props.loading
 * @param {import('../../../types.js').ApiFailure | null} props.error
 * @param {number} props.page 0부터
 * @param {number} props.totalPages
 * @param {(page: number) => void} props.onPageChange
 * @param {() => void} props.onRetry
 * @param {import('react').ReactNode} [props.emptyAction] 공지가 없을 때 보여 줄 버튼 (관리자: 공지 작성)
 */
export default function NoticeList({
  items,
  totalElements,
  selectedId = null,
  loading,
  error,
  page,
  totalPages,
  onPageChange,
  onRetry,
  emptyAction,
}) {
  const header = (
    <h2 className="flex items-center gap-2 text-section-title font-semibold">
      전체 공지
      {!error && totalElements > 0 && (
        <span className="rounded-full bg-primary-soft px-2 text-label font-semibold text-primary-strong tabular-nums">{totalElements}</span>
      )}
    </h2>
  );

  if (error) {
    return (
      <>
        {header}
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={error.message} className="w-full" />
          <Button variant="ghost" size="sm" onClick={onRetry}>다시 시도</Button>
        </div>
      </>
    );
  }

  if (loading && !items.length) {
    return (
      <>
        {header}
        <SkeletonRows rows={5} />
      </>
    );
  }

  if (!items.length) {
    return <EmptyState title="등록된 공지가 없어요" description="새 공지가 올라오면 이곳에서 확인할 수 있어요." action={emptyAction} />;
  }

  const pinned = items.filter((notice) => notice.pinned);
  const recent = items.filter((notice) => !notice.pinned);

  return (
    <>
      {header}
      <div className="flex flex-col gap-4" aria-busy={loading || undefined}>
        {pinned.length > 0 && <Group title="고정 공지" icon="pin" items={pinned} selectedId={selectedId} />}
        {recent.length > 0 && <Group title="최근 공지" items={recent} selectedId={selectedId} />}
      </div>
      <Pagination compact page={page} totalPages={totalPages} onChange={onPageChange} disabled={loading} className="border-t border-border pt-3" />
    </>
  );
}

function Group({ title, icon, items, selectedId }) {
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <h3 className="flex items-center gap-1.5 px-2 text-caption font-semibold text-fg-muted">
        {icon && <Icon name={icon} size={14} />}
        {title}
      </h3>
      <ul className="flex flex-col gap-0.5">
        {items.map((notice) => {
          const selected = notice.id === selectedId;
          return (
            <li key={notice.id}>
              <Link
                to={ROUTES.NOTICE_DETAIL(notice.id)}
                aria-current={selected ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col gap-0.5 rounded-control px-3 py-2.5 text-fg transition-colors',
                  selected ? 'bg-primary-soft' : 'hover:bg-surface-muted',
                )}
              >
                {selected && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />}
                <span className={cn('truncate text-body', selected ? 'font-semibold text-primary-strong' : 'font-medium')}>{notice.title}</span>
                <span className="text-caption text-fg-muted">{formatDate(notice.createdAt)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
