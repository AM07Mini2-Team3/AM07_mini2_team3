import EmptyState from '../../molecules/EmptyState.jsx';
import SkeletonRows from './SkeletonRows.jsx';
import { cn } from '../../../utils/cn.js';

// Tailwind가 찾을 수 있게 클래스 이름을 그대로 적어 둠
const HIDE_BELOW = { '2xl': '@max-2xl:hidden', '3xl': '@max-3xl:hidden' };

/**
 * columns: [{ key, header, width?, align?: 'right', rowHeader?: true, hideBelow?: '2xl' | '3xl', render?: (row) => node }]
 *   hideBelow: 표가 받은 폭이 이보다 좁으면 숨길 열 ('2xl' 672px, '3xl' 768px). 화면 폭이 아니라 표 자리 폭 기준(컨테이너 쿼리)이라
 *   두 칸 배치의 좁은 칸에서도 동작합니다. 버튼·상태 열이 가로 스크롤 뒤로 밀리지 않게 덜 중요한 열(사유·신청일)에 씁니다.
 *   셀 안에서도 @xl: 같은 컨테이너 크기 접두어를 쓸 수 있습니다.
 * getRowProps: 행(tr)에 붙일 속성 (예: 마우스를 올린 행 강조 → onMouseEnter, onFocus, className)
 * 사용 예: <DataTable columns={columns} rows={rows} rowKey="key" loading={loading} emptyTitle="신청이 없어요" />
 */
export default function DataTable({
  columns,
  rows,
  rowKey = 'id',
  loading = false,
  emptyTitle = '내용이 없어요',
  emptyDescription,
  getRowProps,
}) {
  if (loading) return <SkeletonRows rows={4} />;
  if (!rows.length) return <EmptyState title={emptyTitle} description={emptyDescription} className="py-4" />;

  return (
    // relative: 셀 안 sr-only(position:absolute) 문구가 스크롤 영역 밖 기준으로 배치돼 좁은 화면에서 페이지 전체를 옆으로 밀던 문제 방지
    <div className="@container relative overflow-x-auto">
      {/* 숨길 열을 지정한 표는 좁으면 열을 줄여 맞추고, 그 외 표는 전처럼 최소 폭을 두고 가로 스크롤 */}
      <table className={cn('w-full border-collapse text-body', !columns.some((c) => c.hideBelow) && 'min-w-[440px]')}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                style={{ width: c.width }}
                className={cn('bg-surface-muted px-2 py-3 text-left text-caption font-medium text-fg-muted', c.align === 'right' && 'text-right', HIDE_BELOW[c.hideBelow])}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { className: rowClassName, ...rowProps } = getRowProps?.(row) ?? {};
            return (
              <tr key={row[rowKey]} className={cn('[&:last-child>*]:border-b-0', rowClassName)} {...rowProps}>
                {columns.map((c) => {
                  const Cell = c.rowHeader ? 'th' : 'td';
                  return (
                    <Cell
                      key={c.key}
                      scope={c.rowHeader ? 'row' : undefined}
                      className={cn('border-b border-border px-2 py-3 text-left align-middle', c.rowHeader && 'font-medium', c.align === 'right' && 'text-right', HIDE_BELOW[c.hideBelow])}
                    >
                      {c.render ? c.render(row) : row[c.key]}
                    </Cell>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}