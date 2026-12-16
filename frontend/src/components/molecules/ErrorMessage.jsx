import { CircleAlert } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * API 오류 등 화면 단위 오류 안내. 서버 응답의 error.message(ApiResult의 message)를 그대로 보여 줍니다.
 * 입력 칸 하나의 오류는 FormField의 error를 사용합니다.
 *
 * @param {object} props
 * @param {string} [props.message] 비어 있으면 아무것도 그리지 않음
 * @param {string} [props.className]
 *
 * 사용 예: <ErrorMessage message={error} />
 */
export default function ErrorMessage({ message, className }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-control border border-danger-border bg-danger-soft px-3.5 py-3 text-label text-danger',
        className,
      )}
    >
      <CircleAlert size={18} className="mt-px flex-none" />
      <span>{message}</span>
    </div>
  );
}
