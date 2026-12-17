import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const WINDOW = 5; // 한 번에 보여 줄 페이지 번호 수

/** 현재 페이지를 가운데 두는 번호 목록 (0부터 시작) */
function pageNumbers(page, totalPages) {
  const start = Math.max(0, Math.min(page - Math.floor(WINDOW / 2), totalPages - WINDOW));
  return Array.from({ length: Math.min(WINDOW, totalPages) }, (_, i) => start + i);
}

const itemClass =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-button-sm text-label font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-40';

/**
 * 페이지 이동. 페이지 번호는 백엔드 PageResponse.number처럼 0부터 셉니다(화면에는 1부터 표시).
 * 전체가 1페이지 이하면 그리지 않습니다.
 *
 * @param {object} props
 * @param {number} props.page 현재 페이지 (0부터)
 * @param {number} props.totalPages
 * @param {(page: number) => void} props.onChange
 * @param {boolean} [props.disabled=false] 불러오는 중
 * @param {boolean} [props.compact=false] 번호 대신 '1 / 3 페이지'만 표시 (좁은 목록용)
 * @param {string} [props.className]
 *
 * 사용 예: <Pagination page={page} totalPages={totalPages} onChange={setPage} />
 */
export default function Pagination({ page, totalPages, onChange, disabled = false, compact = false, className }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="페이지 이동" className={cn('flex items-center justify-center gap-1', className)}>
      <button
        type="button"
        aria-label="이전 페이지"
        className={cn(itemClass, 'text-fg-muted hover:not-disabled:bg-surface-muted')}
        disabled={disabled || page === 0}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft size={18} />
      </button>
      {compact ? (
        <span aria-live="polite" className="min-w-20 text-center text-label text-fg-muted tabular-nums">
          <strong className="font-semibold text-fg">{page + 1}</strong> / {totalPages} 페이지
        </span>
      ) : pageNumbers(page, totalPages).map((number) => (
        <button
          key={number}
          type="button"
          aria-label={`${number + 1}페이지`}
          aria-current={number === page ? 'page' : undefined}
          className={cn(
            itemClass,
            number === page ? 'bg-primary-soft text-primary-strong' : 'text-fg-muted hover:not-disabled:bg-surface-muted',
          )}
          disabled={disabled}
          onClick={() => number !== page && onChange(number)}
        >
          {number + 1}
        </button>
      ))}
      <button
        type="button"
        aria-label="다음 페이지"
        className={cn(itemClass, 'text-fg-muted hover:not-disabled:bg-surface-muted')}
        disabled={disabled || page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}
