import { useCallback, useState } from 'react';

function currentMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/**
 * 캘린더에 보이는 달 (LeaveCalendar와 함께 씀)
 *
 * 사용 예:
 * const calendarMonth = useCalendarMonth();
 * <LeaveCalendar year={calendarMonth.year} month={calendarMonth.month} onMove={calendarMonth.move} onToday={calendarMonth.goToday} ... />
 * calendarMonth.goTo('2026-12-24') // 그 날짜가 있는 달로
 */
export function useCalendarMonth() {
  const [value, setValue] = useState(currentMonth);

  const move = useCallback(
    (offset) =>
      setValue(({ year, month }) => {
        const index = year * 12 + (month - 1) + offset;
        return { year: Math.floor(index / 12), month: (index % 12) + 1 };
      }),
    [],
  );
  const goToday = useCallback(() => setValue(currentMonth()), []);
  /** @param {string} isoDate 'YYYY-MM-DD' */
  const goTo = useCallback((isoDate) => {
    const [year, month] = String(isoDate).split('-').map(Number);
    if (year && month) setValue({ year, month });
  }, []);

  return { ...value, move, goToday, goTo };
}
