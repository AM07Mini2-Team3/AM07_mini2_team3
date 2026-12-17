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
 * @param {(event: import('react').MouseEvent, notice: import('../../../services/noticeBoardService.js').Notice) => void} [props.onItemClick]
 *   공지를 눌렀을 때 이동 전에 호출. event.preventDefault()로 이동을 막을 수 있음 (작성 화면: 입력 중이면 확인 창)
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
  onItemClick,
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
        {pinned.length > 0 && <Group pinned title="고정 공지" items={pinned} selectedId={selectedId} onItemClick={onItemClick} />}
        {recent.length > 0 && (
          <Group
            title="최근 공지"
            items={recent}
            selectedId={selectedId}
            onItemClick={onItemClick}
            className={cn(pinned.length > 0 && 'border-t border-divider pt-4')}
          />
        )}
      </div>
      <Pagination compact page={page} totalPages={totalPages} onChange={onPageChange} disabled={loading} className="border-t border-border pt-3" />
    </>
  );
}

/*
 * 고정 공지는 회색 바탕 묶음 + 제목 앞 핀 아이콘, 최근 공지는 흰 바탕 + 위 구분선으로 나눠 보입니다.
 * 상태 색(대기 주황 등)은 신청 상태 의미라 쓰지 않습니다. 고른 공지는 두 묶음 모두 primary-soft로 강조합니다.
 */
function Group({ title, pinned = false, items, selectedId, onItemClick, className }) {
  return (
    <section aria-label={title} className={cn('flex flex-col gap-1.5', className)}>
      <h3 className="flex items-center gap-1.5 px-2 text-label font-semibold text-fg-secondary">
        {pinned && <Icon name="pin" size={14} className="text-primary" />}
        {title}
        <span className="text-caption font-medium text-fg-muted tabular-nums">{items.length}</span>
      </h3>
      <ul className={cn('flex flex-col gap-0.5', pinned && 'rounded-control bg-surface-muted p-1')}>
        {items.map((notice) => {
          const selected = notice.id === selectedId;
          return (
            <li key={notice.id}>
              <Link
                to={ROUTES.NOTICE_DETAIL(notice.id)}
                aria-current={selected ? 'page' : undefined}
                onClick={onItemClick && ((event) => onItemClick(event, notice))}
                className={cn(
                  'relative flex flex-col gap-0.5 rounded-control px-3 py-2.5 text-fg transition-colors',
                  selected ? 'bg-primary-soft' : pinned ? 'hover:bg-surface' : 'hover:bg-surface-muted',
                )}
              >
                {selected && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />}
                <span className={cn('flex min-w-0 items-center gap-1.5 text-body', selected ? 'font-semibold text-primary-strong' : 'font-medium')}>
                  {pinned && <Icon name="pin" size={13} className="shrink-0 text-primary" />}
                  <span className="truncate">{notice.title}</span>
                </span>
                <span className="text-caption text-fg-muted">{formatDate(notice.createdAt)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
