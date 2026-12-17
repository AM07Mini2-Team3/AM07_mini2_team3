import { LEAVE_TYPE_LABEL } from '../../../constants/leaveType.js';
import { REQUEST_STATUS } from '../../../constants/requestStatus.js';
import { BUSY_DAY_COUNT, buildMonthWeeks, countByDay, fromDayNumber, layoutWeek, leaveRange, todayDayNumber } from '../../../utils/leaveCalendar.js';
import { cn } from '../../../utils/cn.js';
import { formatPeriod } from '../../../utils/dateFormat.js';
import Button from '../../atoms/Button.jsx';
import Card from '../../atoms/Card.jsx';
import Icon from '../../atoms/Icon.jsx';
import Skeleton from '../../atoms/Skeleton.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
const isWeekend = (column) => column === 0 || column === 6;

/**
 * 월간 휴가 캘린더 (보기 전용). 관리자 승인 화면과 휴가 신청 화면이 함께 씁니다.
 * 승인된 휴가는 진한 막대, 승인 대기는 연한 점선 막대입니다.
 *
 * 관리자 화면: 모든 직원 휴가 + 이름 표시(showName) + 같은 날 BUSY_DAY_COUNT명 이상이면 주황색(showBusy),
 *   표에서 고른 신청(highlightId)은 막대를 강조하고 나머지는 흐리게 합니다.
 * 휴가 신청 화면: 내 휴가만 + 이름 없이 유형만, 신청 폼에서 고른 기간(selection)을 칸 배경으로 미리 보여 줍니다.
 *
 * @param {object} props
 * @param {number} props.year
 * @param {number} props.month 1~12
 * @param {object[]} props.leaves 승인 + 대기 휴가 (id, type, startDate, endDate, status, 관리자 화면은 employeeName)
 * @param {string} [props.title='휴가 일정']
 * @param {boolean} [props.showName=true] 막대에 신청자 이름 표시
 * @param {boolean} [props.showBusy=true] 많이 쉬는 날 강조
 * @param {{ startDate: string, endDate: string } | null} [props.selection] 미리 보여 줄 기간 ('YYYY-MM-DD')
 * @param {number | null} [props.highlightId]
 * @param {boolean} props.loading
 * @param {import('../../../types.js').ApiFailure | null} props.error
 * @param {() => void} props.onRetry
 * @param {(offset: -1 | 1) => void} props.onMove 이전·다음 달
 * @param {() => void} props.onToday
 * @param {string} [props.className]
 */
export default function LeaveCalendar({
  year,
  month,
  leaves,
  title = '휴가 일정',
  showName = true,
  showBusy = true,
  selection = null,
  highlightId = null,
  loading,
  error,
  onRetry,
  onMove,
  onToday,
  className,
}) {
  const weeks = buildMonthWeeks(year, month);
  // 화면에 보이는 날짜만 셈 (기간이 아주 긴 신청이 있어도 멈추지 않게)
  const counts = showBusy ? countByDay(leaves, weeks[0][0], weeks.at(-1)[6]) : new Map();
  // 종료일이 시작일보다 앞서면(폼이 오류로 알려 줌) 칠하지 않음
  const range = selection?.startDate && selection?.endDate ? leaveRange(selection) : null;
  const selected = range && range.start <= range.end ? range : null;
  const today = todayDayNumber();

  return (
    <Card aria-labelledby="leave-calendar-title" aria-busy={loading || undefined} className={className}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 id="leave-calendar-title" className="flex items-center gap-2 text-section-title font-semibold">
          <Icon name="calendar" className="text-primary" />
          {title}
        </h2>

        <div className="flex items-center gap-1 rounded-full border border-border bg-surface-muted p-1">
          <button type="button" aria-label="이전 달" onClick={() => onMove(-1)} className="grid size-8 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg">
            <Icon name="chevronLeft" size={16} />
          </button>
          <span aria-live="polite" className="min-w-24 text-center text-label font-semibold tabular-nums">
            {year}년 {month}월
          </span>
          <button type="button" aria-label="다음 달" onClick={() => onMove(1)} className="grid size-8 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg">
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
        <Button variant="ghost" size="sm" onClick={onToday}>오늘</Button>

        <ul aria-label="범례" className="flex flex-wrap items-center gap-3 text-caption text-fg-muted sm:ml-auto">
          <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-5 rounded-full bg-primary" />승인</li>
          <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-5 rounded-full border border-dashed border-primary bg-primary-soft" />승인 대기</li>
          {showBusy && (
            <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-5 rounded-tag bg-pending-soft" />{BUSY_DAY_COUNT}명 이상 휴가</li>
          )}
          {selected && (
            <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-5 rounded-tag bg-approved-soft" />고른 기간</li>
          )}
        </ul>
      </div>

      {/* 칸 색은 스크린 리더가 읽지 않으므로 고른 기간을 글로도 알려 줌 */}
      {selected && <p className="sr-only">고른 기간 {formatPeriod(selection.startDate, selection.endDate)}</p>}

      {error ? (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage message={error.message} className="w-full" />
          <Button variant="ghost" size="sm" onClick={onRetry}>다시 시도</Button>
        </div>
      ) : loading && !leaves.length ? (
        <Skeleton className="h-80 w-full rounded-panel" />
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[560px] overflow-hidden rounded-panel border border-border">
            <div aria-hidden="true" className="grid grid-cols-7 border-b border-border bg-surface-muted">
              {WEEKDAY_LABELS.map((label, i) => (
                <span key={label} className={cn('px-2.5 py-2 text-caption font-semibold text-fg-muted', i === 0 && 'text-danger', i === 6 && 'text-primary')}>
                  {label}
                </span>
              ))}
            </div>
            {weeks.map((week, i) => (
              <Week
                key={week[0]}
                week={week}
                month={month}
                leaves={leaves}
                counts={counts}
                selected={selected}
                today={today}
                showName={showName}
                highlightId={highlightId}
                last={i === weeks.length - 1}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

/** 칸 배경색. 앞 조건이 우선: 고른 기간 > 많이 쉬는 날 > 다른 달 > 주말 */
function dayBackground(day, column, month, counts, selected) {
  const inMonth = fromDayNumber(day).m === month;
  if (selected && day >= selected.start && day <= selected.end) return 'bg-approved-soft';
  if (inMonth && (counts.get(day) ?? 0) >= BUSY_DAY_COUNT) return 'bg-pending-soft/60';
  if (!inMonth) return 'bg-surface-muted/70';
  if (isWeekend(column)) return 'bg-surface-muted/40';
  return undefined;
}

function Week({ week, month, leaves, counts, selected, today, showName, highlightId, last }) {
  const segments = layoutWeek(week, leaves);

  return (
    <div className={cn('relative grid min-h-24 grid-cols-7 auto-rows-min pb-2', !last && 'border-b border-divider')}>
      {/* 칸 배경: 세로 구분선, 주말·다른 달·많이 쉬는 날·고른 기간 색. 막대 줄 수와 상관없이 주 전체 높이를 채우도록 따로 깔아 둡니다. */}
      <div aria-hidden="true" className="absolute inset-0 grid grid-cols-7">
        {week.map((day, i) => (
          <span key={day} className={cn(i > 0 && 'border-l border-divider', dayBackground(day, i, month, counts, selected))} />
        ))}
      </div>

      {week.map((day, i) => {
        const { m, d } = fromDayNumber(day);
        const inMonth = m === month;
        const count = counts.get(day) ?? 0;
        const isToday = day === today;
        return (
          <span key={day} className="relative flex items-center justify-between px-2 pb-1 pt-2" style={{ gridColumn: i + 1, gridRow: 1 }}>
            <span
              className={cn(
                'grid size-6 place-items-center rounded-full text-label tabular-nums',
                !inMonth ? 'text-border-input' : i === 0 ? 'text-danger' : i === 6 ? 'text-primary' : 'text-fg',
                isToday && 'bg-primary font-bold text-white',
              )}
            >
              {d}
            </span>
            {inMonth && count >= BUSY_DAY_COUNT && (
              <span className="rounded-full bg-surface px-1.5 text-caption font-bold text-pending">{count}명</span>
            )}
          </span>
        );
      })}

      {segments.map(({ leave, from, to, lane, continuesBefore, continuesAfter }) => {
        const approved = leave.status === REQUEST_STATUS.APPROVED;
        const type = LEAVE_TYPE_LABEL[leave.type] ?? '휴가';
        const statusLabel = approved ? '승인' : '승인 대기';
        const highlighted = leave.id === highlightId;
        const dimmed = highlightId != null && !highlighted;
        return (
          <span
            key={leave.id}
            title={showName ? `${leave.employeeName} · ${type} (${statusLabel})` : `${type} (${statusLabel})`}
            className={cn(
              'relative z-10 my-0.5 flex h-6 min-w-0 items-center gap-1.5 rounded-full text-caption font-semibold transition-opacity',
              showName ? 'pl-0.5 pr-2' : 'px-2',
              continuesBefore ? 'ml-0 rounded-l-none pl-2' : 'ml-1.5',
              continuesAfter ? 'mr-0 rounded-r-none' : 'mr-1.5',
              approved ? 'bg-primary text-white' : 'border border-dashed border-primary bg-primary-soft text-primary-strong',
              highlighted && 'shadow-float ring-2 ring-pending ring-offset-1',
              dimmed && 'opacity-35',
            )}
            style={{ gridColumn: `${from + 1} / ${to + 2}`, gridRow: lane + 2 }}
          >
            {showName && !continuesBefore && (
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-5 flex-none place-items-center rounded-full text-[11px] font-bold',
                  approved ? 'bg-white/25 text-white' : 'bg-surface text-primary-strong',
                )}
              >
                {leave.employeeName?.[0]}
              </span>
            )}
            <span className="truncate">
              {showName ? (
                <>
                  {leave.employeeName}
                  <span className="font-medium opacity-80"> · {type}</span>
                </>
              ) : (
                <>
                  {type}
                  {!approved && <span className="font-medium opacity-80"> · 대기</span>}
                </>
              )}
            </span>
            {/* 기간은 칸 위치로만 보이므로 스크린 리더용으로 글로도 붙임 */}
            <span className="sr-only"> ({formatPeriod(leave.startDate, leave.endDate)}, {statusLabel})</span>
          </span>
        );
      })}
    </div>
  );
}
