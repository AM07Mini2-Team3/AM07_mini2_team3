import Icon from '../atoms/Icon.jsx';

/**
 * 카드 제목 줄 (아이콘 + 제목 + 오른쪽 action)
 * 사용 예: <CardHeader icon="list" title="내 신청 현황" action={<Link>전체 보기</Link>} />
 */
export default function CardHeader({ icon, title, action }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-section font-semibold">
        {icon && <Icon name={icon} className="text-primary" />}
        {title}
      </h2>
      {action}
    </div>
  );
}