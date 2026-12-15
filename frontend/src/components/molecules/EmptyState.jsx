import { cn } from '../../utils/cn.js';

/**
 * 목록이 비었을 때 다음 행동을 알려 주는 안내
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {import('react').ReactNode} [props.icon] 22px 선 아이콘 (svg)
 * @param {import('react').ReactNode} [props.action] 보통 <Button variant="secondary" size="sm">
 * @param {string} [props.className]
 *
 * 사용 예:
 * <EmptyState title="아직 신청한 비품이 없어요" description="신청하면 이곳에서 처리 상태를 확인할 수 있어요."
 *   action={<Button variant="secondary" size="sm" onClick={focusForm}>비품 신청하기</Button>} />
 */
export default function EmptyState({ title, description, icon, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2.5 rounded-panel border border-dashed border-border-input px-5 py-7 text-center',
        className,
      )}
    >
      {icon && (
        <div className="flex size-11 items-center justify-center rounded-button-lg bg-primary-soft text-primary" aria-hidden="true">
          {icon}
        </div>
      )}
      <p className="text-button-lg font-semibold">{title}</p>
      {description && <p className="max-w-[36ch] text-label text-fg-muted">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
