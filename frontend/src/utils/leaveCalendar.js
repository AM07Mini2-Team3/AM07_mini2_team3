/*
 * 휴가 캘린더 계산 (화면 없이 순수 함수)
 * 날짜는 'YYYY-MM-DD'를 1970-01-01부터의 일 수(dayNumber)로 바꿔 계산합니다.
 * new Date('YYYY-MM-DD')는 UTC로 해석돼 시간대에 따라 하루가 어긋나므로 Date.UTC로 직접 만듭니다.
 */

const DAY_MS = 86400000;

/** 이 인원 이상 쉬는 날은 캘린더에서 주황색으로 강조 */
export const BUSY_DAY_COUNT = 3;

/** 'YYYY-MM-DD' → 일 수 */
export function toDayNumber(value) {
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

/** 일 수 → { y, m(1~12), d, weekday(0=일) } */
export function fromDayNumber(day) {
  const date = new Date(day * DAY_MS);
  return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate(), weekday: date.getUTCDay() };
}

/** 오늘(사용자 컴퓨터 시간 기준) 일 수 */
export function todayDayNumber() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
}

/** 휴가의 시작·종료 일 수 (종료일이 없으면 시작일 하루) */
export function leaveRange(leave) {
  const start = toDayNumber(leave.startDate);
  return { start, end: leave.endDate ? toDayNumber(leave.endDate) : start };
}

/**
 * 달력 한 달의 주 목록. 일요일부터 시작하고, 앞뒤 달 날짜로 빈칸을 채웁니다.
 * @param {number} year @param {number} month 1~12
 * @returns {number[][]} 주마다 7개의 일 수
 */
export function buildMonthWeeks(year, month) {
  const first = Date.UTC(year, month - 1, 1) / DAY_MS;
  const last = Date.UTC(year, month, 0) / DAY_MS;
  const gridStart = first - fromDayNumber(first).weekday;
  const weeks = [];
  for (let weekStart = gridStart; weekStart <= last; weekStart += 7) {
    weeks.push(Array.from({ length: 7 }, (_, i) => weekStart + i));
  }
  return weeks;
}

/**
 * 한 주에 걸치는 휴가를 막대로 배치합니다. 겹치는 막대는 아래 줄(lane)로 내립니다.
 * @param {number[]} week buildMonthWeeks의 한 주
 * @param {object[]} leaves startDate, endDate가 있는 휴가 목록
 * @returns {{ leave: object, from: number, to: number, lane: number, continuesBefore: boolean, continuesAfter: boolean }[]}
 *   from·to는 0(일)~6(토) 칸 번호
 */
export function layoutWeek(week, leaves) {
  const weekStart = week[0];
  const weekEnd = week[6];
  const segments = leaves
    .map((leave) => ({ leave, ...leaveRange(leave) }))
    .filter(({ start, end }) => start <= weekEnd && end >= weekStart)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const laneEnds = [];
  return segments.map(({ leave, start, end }) => {
    const from = Math.max(start, weekStart) - weekStart;
    const to = Math.min(end, weekEnd) - weekStart;
    let lane = laneEnds.findIndex((laneEnd) => laneEnd < from);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = to;
    return { leave, from, to, lane, continuesBefore: start < weekStart, continuesAfter: end > weekEnd };
  });
}

/*
 * 인원은 '사람' 기준으로 셉니다. 한 사람이 같은 날 연차·병가를 둘 다 신청해도 1명입니다.
 * 관리자 목록 응답에 직원 id가 없어 이름(employeeName)으로 구분합니다. (동명이인은 1명으로 셀 수 있음)
 */
const personOf = (leave) => leave.employeeName;

/** 날짜별 휴가 인원 (일 수 → 명) */
export function countByDay(leaves) {
  const people = new Map(); // 일 수 → Set(이름)
  for (const leave of leaves) {
    const { start, end } = leaveRange(leave);
    for (let day = start; day <= end; day += 1) {
      if (!people.has(day)) people.set(day, new Set());
      people.get(day).add(personOf(leave));
    }
  }
  return new Map([...people].map(([day, names]) => [day, names.size]));
}

/**
 * 이 휴가 기간 중 '다른 사람'이 가장 많이 쉬는 날의 인원 (신청자 본인은 빼고 셈)
 * @param {object} leave @param {object[]} leaves 비교할 전체 휴가 (승인 + 대기)
 */
export function maxOthersOnSameDay(leave, leaves) {
  const others = leaves.filter((other) => personOf(other) !== personOf(leave));
  const counts = countByDay(others);
  const { start, end } = leaveRange(leave);
  let max = 0;
  for (let day = start; day <= end; day += 1) max = Math.max(max, counts.get(day) ?? 0);
  return max;
}
