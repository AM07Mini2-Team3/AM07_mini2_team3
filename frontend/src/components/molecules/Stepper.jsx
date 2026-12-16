import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const circleVariants = cva(
  'relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-label font-semibold',
  {
    variants: {
      state: {
        done: 'border-primary bg-primary text-white',
        current: 'border-primary bg-primary-soft text-primary',
        upcoming: 'border-border-input bg-surface text-fg-muted',
      },
    },
  },
);

const STATE_LABEL = { done: '완료', current: '진행 중', upcoming: '' };

/**
 * 단계 진행 표시 ①②③ (계정 등록)
 *
 * @param {object} props
 * @param {string[]} props.steps 단계 이름 (순서대로)
 * @param {number} props.current 현재 단계 번호 (0부터)
 * @param {string} [props.className]
 *
 * 사용 예: <Stepper steps={['정보 입력', '인증 코드 입력', '완료']} current={1} />
 */
export default function Stepper({ steps, current, className }) {
  return (
    <ol aria-label="진행 단계" className={cn('flex items-start', className)}>
      {steps.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';

        return (
          <li
            key={label}
            aria-current={state === 'current' ? 'step' : undefined}
            className="relative flex flex-1 flex-col items-center gap-1.5"
          >
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2',
                  index <= current ? 'bg-primary' : 'bg-border',
                )}
              />
            )}
            <span className={circleVariants({ state })} aria-hidden="true">
              {state === 'done' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M5 12l5 5L20 7" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                'text-caption',
                state === 'upcoming' ? 'text-fg-muted' : 'font-semibold text-fg-secondary',
              )}
            >
              <span className="sr-only">{index + 1}단계 </span>
              {label}
              {STATE_LABEL[state] && <span className="sr-only"> ({STATE_LABEL[state]})</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
