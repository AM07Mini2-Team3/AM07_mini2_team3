import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn.js';

/**
 * 긴 글을 2줄로 자르고, 넘칠 때만 '펼치기' 버튼을 보여 줍니다. (표 안의 신청 사유 등)
 * 넘침 여부는 실제 화면 폭으로 재므로, 창 크기가 바뀌면 다시 계산합니다.
 *
 * @param {object} props
 * @param {string} props.children 글 (비어 있으면 '-')
 * @param {string} [props.label='사유'] 버튼을 스크린 리더로 읽을 때 무엇을 펼치는지 ("사유 펼치기")
 * @param {string} [props.className]
 *
 * 사용 예: <ExpandableText label="신청 사유">{leave.reason}</ExpandableText>
 */
export default function ExpandableText({ children, label = '사유', className }) {
  const textRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return undefined;
    const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children, expanded]);

  if (!children) return <span className={cn('text-fg-muted', className)}>-</span>;

  return (
    <div className={cn('flex flex-col items-start gap-0.5', className)}>
      <p ref={textRef} className={cn('whitespace-pre-line break-words text-fg-secondary', !expanded && 'line-clamp-2')}>
        {children}
      </p>
      {(overflowing || expanded) && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${label} ${expanded ? '접기' : '펼치기'}`}
          onClick={() => setExpanded((v) => !v)}
          className="cursor-pointer text-caption font-semibold text-primary-strong hover:underline"
        >
          {expanded ? '접기' : '펼치기'}
        </button>
      )}
    </div>
  );
}
