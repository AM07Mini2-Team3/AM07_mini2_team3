import { useState } from 'react';
import Textarea from '../../atoms/Textarea.jsx';
import ConfirmDialog from '../../molecules/ConfirmDialog.jsx';
import FormField from '../../molecules/FormField.jsx';

const REJECT_REASON_MAX = 200; // 백엔드 RejectRequest @Size(max = 200)

/**
 * 승인·반려 확인 창. 판단 직전에 신청 사유 전체를 다시 보여 주고, 반려는 사유를 받습니다.
 * 창을 새로 열 때마다 입력을 비웁니다. (key로 다시 만들면 <dialog>가 바뀌어 닫힌 뒤 포커스가 버튼으로 돌아가지 않으므로 상태만 초기화)
 *
 * @param {object} props
 * @param {{ action: 'approve' | 'reject', kindLabel: string, row: object, summary: string, note?: string } | null} props.target
 *   kindLabel: '휴가' | '비품', summary: '김민수 · 연차 12.22(화) – 12.24(목), 3일', note: 승인 시 덧붙일 안내
 * @param {boolean} props.loading
 * @param {string} [props.reasonError] 서버가 반려 사유를 거부했을 때 문구
 * @param {(rejectReason?: string) => void} props.onConfirm
 * @param {() => void} props.onClose
 */
export default function DecisionDialog({ target, loading, reasonError, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [openedFor, setOpenedFor] = useState(target);
  const reject = target?.action === 'reject';

  // 다른 신청으로 열리면 입력 초기화 (렌더 중 이전 값과 비교하는 React 권장 방식)
  if (target?.row !== openedFor?.row || target?.action !== openedFor?.action) {
    setOpenedFor(target);
    setReason('');
    setError('');
  }

  const handleConfirm = () => {
    if (!reject) {
      onConfirm();
      return;
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('반려 사유를 입력해 주세요.');
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <ConfirmDialog
      open={target != null}
      title={target ? `${target.kindLabel} 신청을 ${reject ? '반려' : '승인'}할까요?` : ''}
      confirmLabel={reject ? '반려하기' : '승인하기'}
      tone={reject ? 'danger' : 'primary'}
      loading={loading}
      onConfirm={handleConfirm}
      onClose={onClose}
    >
      {target && (
        <>
          <p className="text-body text-fg-secondary">{target.summary}</p>
          <div className="flex flex-col gap-1">
            <span className="text-label font-medium text-fg-muted">신청 사유</span>
            <p className="max-h-32 overflow-y-auto whitespace-pre-line break-words rounded-control bg-surface-muted px-3 py-2.5 text-body">
              {target.row.reason || '입력한 사유가 없어요.'}
            </p>
          </div>
          {!reject && target.note && <p className="text-label text-fg-muted">{target.note}</p>}
          {reject && (
            <FormField label="반려 사유" required error={error || reasonError} hint={`신청자에게 그대로 보여요. ${reason.length}/${REJECT_REASON_MAX}자`}>
              <Textarea
                name="rejectReason"
                rows={3}
                maxLength={REJECT_REASON_MAX}
                value={reason}
                autoFocus
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
              />
            </FormField>
          )}
        </>
      )}
    </ConfirmDialog>
  );
}
