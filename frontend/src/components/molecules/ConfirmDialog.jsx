import { useEffect, useId, useRef } from 'react';
import Button from '../atoms/Button.jsx';
import { cn } from '../../utils/cn.js';

/**
 * 확인 창 (브라우저 기본 <dialog>를 모달로 엶)
 * 모달이 열려 있는 동안 뒤 화면은 누를 수 없고, Tab 포커스도 창 안에서만 돌며, Esc로 닫힙니다.
 * 닫히면 브라우저가 창을 열었던 버튼으로 포커스를 돌려줍니다.
 * 확인 버튼은 form 제출이라 입력 칸에서 Enter를 눌러도 확인과 같습니다.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {string} props.title
 * @param {import('react').ReactNode} [props.children] 설명·입력 칸
 * @param {string} props.confirmLabel 확인 버튼 글자 (예: '반려하기')
 * @param {'primary' | 'danger'} [props.tone='primary'] danger면 확인 버튼이 빨간색
 * @param {boolean} [props.loading=false] 처리 중: 확인 버튼에 표시하고 닫기를 막음
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onClose 닫기 버튼·Esc
 *
 * 사용 예:
 * <ConfirmDialog open={open} title="신청을 승인할까요?" confirmLabel="승인하기" onConfirm={approve} onClose={() => setOpen(false)}>
 *   <p>김민수 · 연차 12.22 – 12.24</p>
 * </ConfirmDialog>
 */
export default function ConfirmDialog({ open, title, children, confirmLabel, tone = 'primary', loading = false, onConfirm, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Esc: 브라우저가 바로 닫지 않게 막고 부모 상태로 닫음 (처리 중에는 닫지 않음)
  const handleCancel = (event) => {
    event.preventDefault();
    if (!loading) onClose();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!loading) onConfirm();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="m-auto w-[min(420px,calc(100vw-2rem))] rounded-card border border-border bg-surface p-0 text-fg backdrop:bg-fg/40"
    >
      {open && (
        // noValidate: 브라우저 기본 말풍선 대신 각 칸의 오류 문구(FormField)로 안내
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
          <h2 id={titleId} className="text-section-title font-semibold">{title}</h2>
          {children}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>닫기</Button>
            <Button
              type="submit"
              size="sm"
              loading={loading}
              className={cn(tone === 'danger' && 'bg-danger hover:not-disabled:bg-danger disabled:bg-danger')}
            >
              {confirmLabel}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
