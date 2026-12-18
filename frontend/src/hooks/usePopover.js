import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 버튼으로 여닫는 작은 메뉴(계정 메뉴, 새 신청 메뉴)용 Hook.
 * 바깥을 누르거나 Esc를 누르면 닫히고, Esc로 닫으면 여는 버튼으로 포커스를 돌려줍니다.
 *
 * 사용 예:
 *   const { open, toggle, close, rootRef, triggerRef } = usePopover();
 *   <div ref={rootRef}><button ref={triggerRef} aria-expanded={open} onClick={toggle} />{open && <div>...</div>}</div>
 */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      // 메뉴가 Esc를 처리했다고 표시 (발표 자료 시연 창이 같은 Esc로 함께 닫히지 않게)
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return { open, toggle, close, rootRef, triggerRef };
}
