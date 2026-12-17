import { REQUEST_STATUS, REQUEST_STATUS_LABEL } from '../../../constants/requestStatus.js';
import Button from '../../atoms/Button.jsx';
import Select from '../../atoms/Select.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import FilterChips from '../../molecules/FilterChips.jsx';
import Pagination from '../../molecules/Pagination.jsx';
import DataTable from './DataTable.jsx';

const STATUS_FILTERS = [
  { value: '', label: '전체' },
  ...Object.values(REQUEST_STATUS).map((status) => ({ value: status, label: REQUEST_STATUS_LABEL[status] })),
];

/**
 * 신청 목록 공통 틀 (상태 필터 + 안내 문구 + 표 + 페이지 이동)
 * 내 휴가·비품 목록과 관리자 승인 목록이 열(columns)과 빈 목록 문구만 다르게 넘겨 씁니다. 데이터는 usePagedList 결과를 그대로 받습니다.
 *
 * @param {object} props
 * @param {object[]} props.columns DataTable 열 정의
 * @param {object[]} props.items
 * @param {boolean} props.loading
 * @param {import('../../../types.js').ApiFailure | null} props.error 목록 불러오기 실패
 * @param {string} props.status '' = 전체
 * @param {(status: string) => void} props.onStatusChange
 * @param {number} props.page 0부터
 * @param {number} props.totalPages
 * @param {(page: number) => void} props.onPageChange
 * @param {() => void} props.onRetry
 * @param {string} props.emptyTitle 전체 보기에서 신청이 없을 때 제목
 * @param {string} [props.emptyDescription]
 * @param {string} [props.message] 취소 결과 등 목록 위 안내 (오류면 messageTone="error")
 * @param {'error' | 'info'} [props.messageTone='info']
 * @param {{ value: string, label: string }[]} [props.statusOptions] 상태 필터 (기본: 전체 + 모든 상태)
 * @param {(row: object) => object} [props.getRowProps] DataTable 행 속성 (행 강조 등)
 * @param {{ value: string, label: string }[]} [props.sortOptions] 넘기면 필터 오른쪽에 정렬 선택 표시 (관리자 목록)
 * @param {string} [props.sort]
 * @param {(sort: string) => void} [props.onSortChange]
 */
export default function RequestList({
  columns,
  statusOptions = STATUS_FILTERS,
  getRowProps,
  sortOptions,
  sort,
  onSortChange,
  items,
  loading,
  error,
  status,
  onStatusChange,
  page,
  totalPages,
  onPageChange,
  onRetry,
  emptyTitle,
  emptyDescription,
  message = '',
  messageTone = 'info',
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips label="신청 상태" options={statusOptions} value={status} onChange={onStatusChange} disabled={loading} />
        {sortOptions && (
          <label className="flex items-center gap-2 text-label text-fg-muted">
            정렬
            <span className="w-40">
              <Select options={sortOptions} value={sort} onChange={(event) => onSortChange(event.target.value)} className="min-h-9 text-label" />
            </span>
          </label>
        )}
      </div>

      {messageTone === 'error' ? (
        <ErrorMessage message={message} />
      ) : (
        <p role="status" className={message ? 'text-label text-fg-muted' : 'sr-only'}>{message}</p>
      )}

      {error ? (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={error.message} className="w-full" />
          <Button variant="ghost" size="sm" onClick={onRetry}>다시 시도</Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          emptyTitle={status ? `${REQUEST_STATUS_LABEL[status]} 상태의 신청이 없어요` : emptyTitle}
          emptyDescription={status ? undefined : emptyDescription}
          getRowProps={getRowProps}
        />
      )}

      <Pagination page={page} totalPages={totalPages} onChange={onPageChange} disabled={loading} />
    </div>
  );
}
