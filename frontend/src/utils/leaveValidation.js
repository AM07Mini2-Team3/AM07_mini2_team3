/**
 * 휴가 신청 입력 검증과 일수 계산
 * 날짜·반차·주말 연차·잔여·병가 일수·기간 겹침은 백엔드 LeaveService와 같은 규칙이고 서버가 다시 검사합니다.
 * 겹침 기준(내 대기·승인 휴가, 시작일·종료일 포함)도 서버와 같아, 화면 검사를 통과했는데 서버가 막는 경우는
 * 다른 탭에서 방금 낸 신청처럼 화면 목록이 오래된 때뿐입니다. (서버 응답 409 OVERLAPPING_LEAVE_REQUEST)
 */

import { LEAVE_TYPE_LABEL } from '../constants/leaveType.js';
import { REQUEST_STATUS_LABEL } from '../constants/requestStatus.js';
import { formatPeriod } from './dateFormat.js';

export const LEAVE_REASON_MAX = 200;
/** 병가 한 번 신청 최대 일수 (주말 포함 달력 기준, 백엔드 MAX_SICK_LEAVE_CALENDAR_DAYS) */
export const SICK_LEAVE_MAX_DAYS = 5;

/** 오늘 날짜 'YYYY-MM-DD' (로컬 시간. toISOString은 UTC라 새벽에 하루 어긋나서 쓰지 않음) */
export function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** 'YYYY-MM-DD' → UTC 자정 기준 일 번호 (서머타임 영향 없음) */
const dayNumber = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
};

/**
 * 시작일~종료일의 평일 수. 날짜가 비었거나 역순이면 0
 * 백엔드 LeaveService.countWeekdays와 같은 방식: 완전한 주 × 5 + 남은 0~6일만 하나씩 셈 (기간이 길어도 계산량 일정)
 */
export function countWeekdays(startDate, endDate) {
  if (!startDate || !endDate || endDate < startDate) return 0;
  const start = dayNumber(startDate);
  const totalDays = dayNumber(endDate) - start + 1;
  let count = Math.floor(totalDays / 7) * 5;
  const remainderStart = start + Math.floor(totalDays / 7) * 7;
  for (let day = remainderStart; day < start + totalDays; day += 1) {
    const weekday = new Date(day * DAY_MS).getUTCDay(); // 0 일요일 ~ 6 토요일
    if (weekday !== 0 && weekday !== 6) count += 1;
  }
  return count;
}

/** 차감될 휴가 일수: 반차 0.5, 병가 0, 연차는 평일 수 */
export function leaveDays({ type, startDate, endDate }) {
  if (type === 'HALF') return 0.5;
  if (type === 'SICK') return 0;
  return countWeekdays(startDate, endDate);
}

/**
 * 기간이 겹치는 기존 휴가 (대기·승인만 넘겨받음). 하루라도 겹치면 반환, 없으면 null
 * 겹침 조건: 기존 시작일 <= 새 종료일 && 기존 종료일 >= 새 시작일
 *
 * @param {{ startDate: string, endDate: string }} period
 * @param {{ startDate: string, endDate: string }[]} existing
 */
export function findOverlappingLeave({ startDate, endDate }, existing) {
  if (!startDate || !endDate || endDate < startDate) return null;
  return existing.find((leave) => leave.startDate <= endDate && leave.endDate >= startDate) ?? null;
}

/** 서버 409 OVERLAPPING_LEAVE_REQUEST 코드 */
export const LEAVE_OVERLAP_CODE = 'OVERLAPPING_LEAVE_REQUEST';

/**
 * 서버가 겹침으로 막았을 때 기간 칸에 보일 문구. 화면 검사 문구("…와 기간이 겹쳐요.")와 말투를 맞춤.
 * 휴가 목록을 다시 불러오면 어떤 휴가와 겹치는지 나오는 화면 검사 문구로 바뀝니다.
 */
export const LEAVE_OVERLAP_MESSAGE = '이미 신청한 휴가와 기간이 겹쳐요. 캘린더에서 날짜를 확인해 주세요.';

/** 기간 문제를 붙일 칸: 반차는 종료일이 잠겨 있어 시작일, 그 외는 종료일 */
export const leavePeriodField = (type) => (type === 'HALF' ? 'startDate' : 'endDate');

/**
 * 날짜를 다 고르는 즉시 보여 줄 기간 문제 (병가 최대 일수, 기존 휴가와 겹침). 없으면 ''
 * 폼은 이 값을 한 번 계산해 바로 표시하고, getLeaveFormErrors에도 넘겨 제출을 막습니다.
 *
 * @param {{ type: string, startDate: string, endDate: string }} values
 * @param {{ type: string, status: string, startDate: string, endDate: string }[] | null} [existing]
 *   내 대기·승인 휴가. null이면 아직 모름(불러오는 중·실패) → 겹침 검사 생략
 */
export function getLeavePeriodIssue({ type, startDate, endDate }, existing = null) {
  if (!startDate || !endDate || endDate < startDate) return '';
  if (type === 'SICK' && dayNumber(endDate) - dayNumber(startDate) + 1 > SICK_LEAVE_MAX_DAYS) {
    return `병가는 한 번에 최대 ${SICK_LEAVE_MAX_DAYS}일까지 신청할 수 있어요.`;
  }
  const overlap = existing ? findOverlappingLeave({ startDate, endDate }, existing) : null;
  if (overlap) {
    const label = [formatPeriod(overlap.startDate, overlap.endDate), LEAVE_TYPE_LABEL[overlap.type]].filter(Boolean).join(' ');
    const status = REQUEST_STATUS_LABEL[overlap.status];
    return `이미 신청한 휴가(${status ? `${label}, ${status}` : label})와 기간이 겹쳐요.`;
  }
  return '';
}

/**
 * @param {{ type: string, startDate: string, endDate: string, reason: string }} values
 * @param {number | null} [remaining] 잔여 휴가 (모르면 검사 생략, 서버가 다시 확인)
 * @param {string} [periodIssue] getLeavePeriodIssue 결과 (병가 일수·겹침). 있으면 leavePeriodField 칸 오류로 넣음
 * @returns {Record<string, string>} 칸 이름 → 오류 문구
 */
export function getLeaveFormErrors({ type, startDate, endDate, reason }, remaining = null, periodIssue = '') {
  const errors = {};
  if (!type) errors.type = '휴가 유형을 선택해 주세요.';
  if (!startDate) errors.startDate = '시작일을 선택해 주세요.';
  else if (startDate < todayIso()) errors.startDate = '오늘 이후 날짜를 선택해 주세요.';
  if (!endDate) errors.endDate = '종료일을 선택해 주세요.';
  else if (startDate && endDate < startDate) errors.endDate = '종료일은 시작일과 같거나 이후여야 합니다.';
  if (reason.length > LEAVE_REASON_MAX) errors.reason = `사유는 ${LEAVE_REASON_MAX}자 이하로 입력해 주세요.`;
  if (Object.keys(errors).length) return errors;

  if (periodIssue) {
    errors[leavePeriodField(type)] = periodIssue;
  } else if (type === 'ANNUAL' && countWeekdays(startDate, endDate) === 0) {
    errors.endDate = '주말만 포함된 기간은 연차로 신청할 수 없습니다.';
  } else if (remaining != null && leaveDays({ type, startDate, endDate }) > remaining) {
    errors.endDate = `잔여 휴가(${remaining}일)보다 긴 기간입니다.`;
  }
  return errors;
}
