import { LEAVE_TYPE_LABEL } from '../../../constants/leaveType.js';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import { describeLeave } from '../../../utils/adminRequests.js';
import { formatDays, formatPeriod } from '../../../utils/dateFormat.js';
import { cn } from '../../../utils/cn.js';
import Badge from '../../atoms/Badge.jsx';
import AdminRequestList from './AdminRequestList.jsx';

/**
 * 관리자 휴가 승인 목록: 기간·유형 열을 정해 AdminRequestList에 넘깁니다.
 * 대기 중인 신청은 기간 아래에 "같은 날 휴가 N명"을 글자로 보여 줍니다. (캘린더를 보지 않아도 겹침을 알 수 있게)
 * 행에 마우스를 올리거나 행 안의 버튼으로 포커스가 가면 onHighlight로 알려 캘린더에서 강조합니다.
 *
 * @param {object} props AdminRequestList props (목록 props + onApprove, onReject, busy)
 * @param {(leave: object) => number} props.overlapOf 그 기간에 다른 사람이 가장 많이 쉬는 날의 인원
 * @param {number | null} props.highlightId
 * @param {(id: number | null) => void} props.onHighlight
 */
export default function AdminLeaveList({ overlapOf, highlightId, onHighlight, ...listProps }) {
  const detailColumns = [
    {
      key: 'period', header: '기간',
      render: (leave) => {
        const overlap = leave.status === REQUEST_STATUS.PENDING ? overlapOf(leave) : 0;
        return (
          <span className="flex flex-col items-start gap-0.5">
            <span className="@xl:whitespace-nowrap">{formatPeriod(leave.startDate, leave.endDate)}</span>
            {/* 병가는 서버가 0일로 계산 (연차에서 빠지지 않음) */}
            <span className="text-caption text-fg-muted">{Number(leave.days) > 0 ? formatDays(leave.days) : '연차 차감 없음'}</span>
            {overlap > 0 && (
              <span className="rounded-tag bg-pending-soft px-1.5 py-px text-caption font-semibold whitespace-nowrap text-pending">같은 날 휴가 {overlap}명</span>
            )}
          </span>
        );
      },
    },
    {
      key: 'type', header: '유형',
      render: (leave) => <Badge tone={leave.type === 'SICK' ? 'neutral' : 'primary'}>{LEAVE_TYPE_LABEL[leave.type] ?? leave.type}</Badge>,
    },
  ];

  return (
    <AdminRequestList
      {...listProps}
      detailColumns={detailColumns}
      describe={describeLeave}
      emptyTitle="휴가 신청이 없어요"
      getRowProps={(leave) => ({
        onMouseEnter: () => onHighlight(leave.id),
        onMouseLeave: () => onHighlight(null),
        onFocus: () => onHighlight(leave.id),
        onBlur: () => onHighlight(null),
        className: cn(leave.id === highlightId && '[&>*]:bg-surface-muted'),
      })}
    />
  );
}
