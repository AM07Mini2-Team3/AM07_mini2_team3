/**
 * 휴가 신청 입력 검증과 일수 계산 (백엔드 LeaveService 규칙과 같게)
 * 서버도 같은 규칙으로 다시 검사하므로, 여기서는 제출 전에 빨리 알려 주는 용도입니다.
 */

export const LEAVE_REASON_MAX = 200;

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
 * @param {{ type: string, startDate: string, endDate: string, reason: string }} values
 * @param {number | null} [remaining] 잔여 휴가 (모르면 검사 생략, 서버가 다시 확인)
 * @returns {Record<string, string>} 칸 이름 → 오류 문구
 */
export function getLeaveFormErrors({ type, startDate, endDate, reason }, remaining = null) {
  const errors = {};
  if (!type) errors.type = '휴가 유형을 선택해 주세요.';
  if (!startDate) errors.startDate = '시작일을 선택해 주세요.';
  else if (startDate < todayIso()) errors.startDate = '오늘 이후 날짜를 선택해 주세요.';
  if (!endDate) errors.endDate = '종료일을 선택해 주세요.';
  else if (startDate && endDate < startDate) errors.endDate = '종료일은 시작일과 같거나 이후여야 합니다.';
  if (reason.length > LEAVE_REASON_MAX) errors.reason = `사유는 ${LEAVE_REASON_MAX}자 이하로 입력해 주세요.`;
  if (Object.keys(errors).length) return errors;

  if (type === 'ANNUAL' && countWeekdays(startDate, endDate) === 0) {
    errors.endDate = '주말만 포함된 기간은 연차로 신청할 수 없습니다.';
  } else if (remaining != null && leaveDays({ type, startDate, endDate }) > remaining) {
    errors.endDate = `잔여 휴가(${remaining}일)보다 긴 기간입니다.`;
  }
  return errors;
}
