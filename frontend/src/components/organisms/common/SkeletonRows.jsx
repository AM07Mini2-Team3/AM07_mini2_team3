import Skeleton from '../../atoms/Skeleton.jsx';

// 목록·카드를 불러오는 동안 자리를 채웁니다 (Skeleton 사용법이 바뀌면 여기만 수정)
export default function SkeletonRows({ rows = 3 }) {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={i === rows - 1 ? 'h-4 w-3/5' : 'h-4 w-full'} />
      ))}
    </div>
  );
}