/**
 * 백엔드 날짜 문자열을 화면용으로 바꿉니다.
 * LocalDate는 'YYYY-MM-DD', LocalDateTime은 'YYYY-MM-DDTHH:mm:ss'(시간대 없음)로 옵니다.
 * new Date('YYYY-MM-DD')는 UTC로 해석되어 하루가 어긋날 수 있어, 날짜는 문자열을 직접 나눠 씁니다.
 */

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function parts(value) {
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  return { y, m, d };
}

/** '2026-12-28' → '12.28(월)' */
export function formatDay(value) {
  if (!value) return '';
  const { y, m, d } = parts(value);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${m}.${String(d).padStart(2, '0')}(${weekday})`;
}

/**
 * 시작일~종료일 → '12.28(월) – 12.30(수)', 같은 날이면 하루만
 * 줄이 바뀔 때 '–'만 한 줄에 남지 않도록 앞 공백은 줄바꿈 없는 공백(\u00a0)
 */
export function formatPeriod(startDate, endDate) {
  if (!endDate || startDate === endDate) return formatDay(startDate);
  return `${formatDay(startDate)}\u00a0– ${formatDay(endDate)}`;
}

/** '2026-12-16T10:12:00' → '2026.12.16' */
export function formatDate(value) {
  if (!value) return '';
  const { y, m, d } = parts(value);
  return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;
}

/** 0.5 → '0.5일', 3 → '3일' */
export function formatDays(days) {
  return `${Number(days)}일`;
}
