import { cn } from '../../utils/cn.js';

/**
 * 페이지 제목 줄 (제목 + 설명 + 오른쪽 action)
 * MainTemplate 안의 업무 화면들이 같은 모양의 제목을 쓰도록 맞춥니다.
 *
 * @param {object} props
 * @param {string} props.title 페이지의 h1
 * @param {string} [props.description]
 * @param {import('react').ReactNode} [props.action] 보통 <Button>
 * @param {string} [props.className]
 *
 * 사용 예: <PageHeader title="휴가 신청" description="휴가를 신청하고 처리 상태를 확인합니다." />
 */
export default function PageHeader({ title, description, action, className }) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-page-title font-bold tracking-tight">{title}</h1>
        {description && <p className="text-body text-fg-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}
