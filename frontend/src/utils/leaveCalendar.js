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

/** 한 주에 보여 줄 막대 줄 수. 넘치는 휴가는 날짜 칸에 이니셜 동그라미로 묶어 보여 줌 (주 높이가 끝없이 늘지 않게) */
export const MAX_VISIBLE_LANES = 2;

/** 날짜 칸 하나에 그리는 동그라미 수 (좁은 칸에도 들어가게). 넘치면 마지막 자리는 '+N' */
export const MAX_DAY_FACES = 3;

/**
 * 칸(0~6)마다 막대로 못 그린 휴가 목록. 순서는 layoutWeek 순서(시작이 빠른 순, 같으면 긴 휴가 먼저)라
 * 여러 날 이어지는 휴가는 날마다 같은 자리에 오기 쉬움
 * @param {{ leave: object, from: number, to: number, lane: number }[]} segments layoutWeek 결과
 * @param {number} [maxLanes]
 * @returns {object[][]}
 */
export function hiddenLeavesByColumn(segments, maxLanes = MAX_VISIBLE_LANES) {
  const hidden = Array.from({ length: 7 }, () => []);
  for (const { leave, from, to, lane } of segments) {
    if (lane < maxLanes) continue;
    for (let column = from; column <= to; column += 1) hidden[column].push(leave);
  }
  return hidden;
}

/**
 * 칸에 그릴 동그라미: MAX_DAY_FACES명까지는 모두, 넘치면 (MAX_DAY_FACES - 1)명 + 나머지 수
 * @param {object[]} hidden 그날 막대로 못 그린 휴가
 * @returns {{ faces: object[], rest: object[] }}
 */
export function splitDayFaces(hidden, maxFaces = MAX_DAY_FACES) {
  if (hidden.length <= maxFaces) return { faces: hidden, rest: [] };
  return { faces: hidden.slice(0, maxFaces - 1), rest: hidden.slice(maxFaces - 1) };
}

/**
 * 그날 휴가 목록 (승인 먼저, 그다음 이름순)
 * @param {object[]} leaves @param {number} day 일 수
 */
export function leavesOnDay(leaves, day) {
  return leaves
    .filter((leave) => {
      const { start, end } = leaveRange(leave);
      return start <= day && end >= day;
    })
    .sort((a, b) => (a.status === b.status ? String(a.employeeName ?? '').localeCompare(String(b.employeeName ?? ''), 'ko') : a.status === 'APPROVED' ? -1 : 1));
}

/*
 * 인원은 '사람' 기준으로 셉니다. 한 사람이 같은 날 연차·병가를 둘 다 신청해도 1명입니다.
 * 관리자 목록 응답에 직원 id가 없어 이름(employeeName)으로 구분합니다. (동명이인은 1명으로 셀 수 있음)
 */
const personOf = (leave) => leave.employeeName;

/*
 * 기간이 아주 긴 신청(예: 종료일 9999-12-31)이 와도 브라우저가 멈추지 않게,
 * 날짜를 하나씩 펼치는 계산은 화면에 보이는 구간 안에서만 하고, 겹침 계산은 구간끼리 비교합니다.
 */

/**
 * 날짜별 휴가 인원 (일 수 → 명). from~to(캘린더에 보이는 날짜) 안만 셉니다.
 * @param {object[]} leaves @param {number} from 일 수 @param {number} to 일 수
 */
export function countByDay(leaves, from, to) {
  const people = new Map(); // 일 수 → Set(이름)
  for (const leave of leaves) {
    const range = leaveRange(leave);
    const start = Math.max(range.start, from);
    const end = Math.min(range.end, to);
    for (let day = start; day <= end; day += 1) {
      if (!people.has(day)) people.set(day, new Set());
      people.get(day).add(personOf(leave));
    }
  }
  return new Map([...people].map(([day, names]) => [day, names.size]));
}

/**
 * 이 휴가 기간 중 '다른 사람'이 가장 많이 쉬는 날의 인원 (신청자 본인은 빼고 셈)
 * 사람마다 겹치는 구간을 합친 뒤(같은 사람은 하루에 1명) 시작·끝 지점만 훑어 최댓값을 구합니다. 날짜 수와 상관없이 신청 건수만큼만 계산합니다.
 * @param {object} leave @param {object[]} leaves 비교할 전체 휴가 (승인 + 대기)
 */
export function maxOthersOnSameDay(leave, leaves) {
  const { start, end } = leaveRange(leave);
  const rangesByPerson = new Map(); // 이름 → 이 휴가 기간과 겹치는 [시작, 끝] 목록
  for (const other of leaves) {
    const person = personOf(other);
    if (person === personOf(leave)) continue;
    const range = leaveRange(other);
    const from = Math.max(range.start, start);
    const to = Math.min(range.end, end);
    if (from > to) continue;
    if (!rangesByPerson.has(person)) rangesByPerson.set(person, []);
    rangesByPerson.get(person).push([from, to]);
  }

  const events = []; // [날짜, +1 시작 | -1 끝난 다음 날]
  for (const ranges of rangesByPerson.values()) {
    ranges.sort((a, b) => a[0] - b[0]);
    let [mergedStart, mergedEnd] = ranges[0];
    for (const [from, to] of ranges.slice(1)) {
      if (from <= mergedEnd + 1) {
        mergedEnd = Math.max(mergedEnd, to);
      } else {
        events.push([mergedStart, 1], [mergedEnd + 1, -1]);
        [mergedStart, mergedEnd] = [from, to];
      }
    }
    events.push([mergedStart, 1], [mergedEnd + 1, -1]);
  }

  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]); // 같은 날이면 끝(-1)을 먼저
  let current = 0;
  let max = 0;
  for (const [, delta] of events) {
    current += delta;
    max = Math.max(max, current);
  }
  return max;
}
