import { useCallback, useEffect, useRef } from 'react';

/**
 * 폼 포커스 예약. 다음 렌더가 끝난 뒤(요청 중이 아닐 때)
 * 오류 칸(aria-invalid) → 없으면 data-autofocus 요소로 포커스를 옮깁니다.
 * 요청 중 입력이 잠기면 포커스가 사라지므로, 키보드·스크린 리더 사용자를 위해 되돌립니다.
 *
 * @param {import('react').RefObject<HTMLElement | null>} containerRef 폼 영역
 * @param {object} [options]
 * @param {boolean} [options.pending=false] 요청 중이면 끝날 때까지 기다림
 * @param {boolean} [options.onMount=false] 처음 그려질 때도 포커스 (단계 이동 직후 등)
 * @returns {() => void} 포커스 예약 함수 (제출·실패 처리에서 호출)
 *
 * 사용 예: const requestFocus = useFieldFocus(formRef, { pending });
 */
export function useFieldFocus(containerRef, { pending = false, onMount = false } = {}) {
  const requested = useRef(onMount);

  useEffect(() => {
    if (!requested.current || pending) return;
    requested.current = false;
    const root = containerRef.current;
    (root?.querySelector('[aria-invalid="true"]') ?? root?.querySelector('[data-autofocus]'))?.focus();
  });

  return useCallback(() => {
    requested.current = true;
  }, []);
}
