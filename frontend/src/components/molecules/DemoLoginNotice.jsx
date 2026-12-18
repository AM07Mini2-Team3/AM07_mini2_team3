import { Info } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * 데모 로그인 버튼 근처에 두는 공유 계정 주의 안내
 * 사용 예: <DemoLoginNotice />
 */
export default function DemoLoginNotice({ className }) {
  return (
    <p
      role="note"
      className={cn(
        'flex items-start gap-2 rounded-control bg-pending-soft px-3.5 py-3 text-label leading-normal text-pending',
        className,
      )}
    >
      <Info size={16} strokeWidth={2} className="mt-px flex-none" aria-hidden="true" />
      <span>
        공유 데모 계정입니다. 다른 사용자도 이 계정의 휴가·비품 신청 내역을 조회하거나 취소할 수 있으니, 개인정보와
        민감한 내용은 입력하지 마세요.
      </span>
    </p>
  );
}