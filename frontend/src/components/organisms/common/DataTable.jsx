import EmptyState from '../../molecules/EmptyState.jsx';
import SkeletonRows from './SkeletonRows.jsx';
import { cn } from '../../../utils/cn.js';

/**
 * columns: [{ key, header, width?, align?: 'right', rowHeader?: true, render?: (row) => node }]
 * 사용 예: <DataTable columns={columns} rows={rows} rowKey="key" loading={loading} emptyTitle="신청이 없어요" />
 */
export default function DataTable({ columns, rows, rowKey = 'id', loading = false, emptyTitle = '내용이 없어요', emptyDescription }) {
  if (loading) return <SkeletonRows rows={4} />;
  if (!rows.length) return <EmptyState title={emptyTitle} description={emptyDescription} className="py-4" />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] border-collapse text-body">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                style={{ width: c.width }}
                className={cn('bg-surface-muted px-2 py-3 text-left text-caption font-medium text-fg-muted', c.align === 'right' && 'text-right')}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]} className="[&:last-child>*]:border-b-0">
              {columns.map((c) => {
                const Cell = c.rowHeader ? 'th' : 'td';
                return (
                  <Cell
                    key={c.key}
                    scope={c.rowHeader ? 'row' : undefined}
                    className={cn('border-b border-border px-2 py-3 text-left align-middle', c.rowHeader && 'font-medium', c.align === 'right' && 'text-right')}
                  >
                    {c.render ? c.render(row) : row[c.key]}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}