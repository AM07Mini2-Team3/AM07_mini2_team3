import { LEAVE_TYPE_LABEL } from '../constants/leaveType.js';
import { formatDays, formatPeriod } from './dateFormat.js';
import { leaveRange, todayDayNumber } from './leaveCalendar.js';

/*
 * 관리자 목록 정렬
 * createdAt은 'YYYY-MM-DDTHH:mm:ss' 문자열이라 글자 순서 비교가 곧 시간 순서입니다.
 */
const byCreatedDesc = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
const byCreatedAsc = (a, b) => -byCreatedDesc(a, b);

/**
 * 휴가가 오늘에서 얼마나 가까운지: 진행 중(0) → 다가오는 휴가(가까운 날부터) → 지난 휴가(최근에 끝난 것부터)
 * 반환값 [묶음, 거리]를 앞에서부터 비교합니다.
 */
function upcomingKey(leave, today) {
  const { start, end } = leaveRange(leave);
  if (start <= today && today <= end) return [0, 0];
  if (start > today) return [1, start - today];
  return [2, today - end];
}

/** 휴가 정렬 기준 (기본: 신청일 최신순 = 서버 순서) */
export const LEAVE_SORTS = [
  { value: 'createdDesc', label: '신청일 최신순', compare: byCreatedDesc },
  { value: 'createdAsc', label: '신청일 오래된순', compare: byCreatedAsc },
  {
    value: 'upcoming', label: '휴가일 가까운순',
    compare: (a, b) => {
      const today = todayDayNumber();
      const [groupA, distanceA] = upcomingKey(a, today);
      const [groupB, distanceB] = upcomingKey(b, today);
      return groupA - groupB || distanceA - distanceB || byCreatedAsc(a, b);
    },
  },
];

/** 비품 정렬 기준 */
export const SUPPLY_SORTS = LEAVE_SORTS.slice(0, 2);

/*
 * 관리자 승인 화면에서 신청 한 건을 글로 설명하는 함수들
 * 버튼 aria-label, 확인 창 요약, 처리 결과 안내에 같은 문장을 씁니다.
 */

/** '김민수 연차 12.22(화) – 12.24(목)' */
export function describeLeave(leave) {
  return `${leave.employeeName} ${LEAVE_TYPE_LABEL[leave.type] ?? '휴가'} ${formatPeriod(leave.startDate, leave.endDate)}`;
}

/** '김민수 모니터 2개' */
export function describeSupply(supply) {
  return `${supply.employeeName} ${supply.itemName} ${supply.quantity}개`;
}

/** 확인 창 요약: '김민수 · 연차 12.22(화) – 12.24(목), 3일' */
export function summarizeLeave(leave) {
  const days = Number(leave.days) > 0 ? `, ${formatDays(leave.days)}` : ''; // 병가는 0일
  return `${leave.employeeName} · ${LEAVE_TYPE_LABEL[leave.type] ?? '휴가'} ${formatPeriod(leave.startDate, leave.endDate)}${days}`;
}

/** 확인 창 요약: '김민수 · 모니터 2개' */
export function summarizeSupply(supply) {
  return `${supply.employeeName} · ${supply.itemName} ${supply.quantity}개`;
}

/** 휴가 승인 시 안내: 서버가 승인과 함께 신청 일수만큼 사용 휴가를 늘림 (병가는 0일) */
export function leaveApprovalNote(leave) {
  const days = Number(leave.days);
  return days > 0
    ? `승인하면 ${leave.employeeName} 님의 남은 연차에서 ${formatDays(days)}이 빠집니다.`
    : '이 신청은 남은 연차에서 빠지지 않습니다.';
}
