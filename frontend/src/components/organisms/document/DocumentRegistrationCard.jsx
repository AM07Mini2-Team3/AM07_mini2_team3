import { useState } from 'react';
import { getData, postData } from '../../../services/http.js';
import { getErrorMessage } from '../../../services/apiError.js';
import { useAuthStore } from '../../../store/authStore.js';
import { DOCUMENT_COLLECTION_OPTIONS, DOCUMENT_UPLOAD_MAX_BYTES } from '../../../constants/documentTypes.js';
import { cn } from '../../../utils/cn.js';
import Card from '../../atoms/Card.jsx';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import Select from '../../atoms/Select.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';
import FormField from '../../molecules/FormField.jsx';

const fileInputClasses = [
  'block min-h-11 w-full cursor-pointer rounded-control border border-border-input bg-surface text-body text-fg',
  'file:mr-3 file:h-full file:cursor-pointer file:border-0 file:bg-primary-soft file:px-4 file:py-2.5 file:text-label file:font-medium file:text-primary-strong',
  'disabled:cursor-not-allowed disabled:opacity-60',
].join(' ');

/**
 * 관리자 규정 문서 등록 카드 (규정 문서 화면 오른쪽)
 * @param {object} props
 * @param {() => void} [props.onRegistered] 등록이 끝나면 호출 (목록 다시 불러오기)
 */
export default function DocumentRegistrationCard({ onRegistered }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function upload(event) {
    event.preventDefault();
    if (busy) return;
    const sessionId = useAuthStore.getState().sessionId;
    if (!sessionId) {
      setStatus('로그인 상태를 확인한 뒤 다시 등록하세요.');
      return;
    }
    const element = event.currentTarget;
    const form = new FormData(element);
    const file = form.get('file');
    if (!file.size || file.size > DOCUMENT_UPLOAD_MAX_BYTES || !/\.(md|txt|pdf)$/i.test(file.name)) {
      setStatus('5MB 이하의 비어 있지 않은 MD, TXT, PDF 파일을 선택하세요.');
      return;
    }
    const collection = form.get('collection');
    setBusy(true);
    setStatus('현재 등록 상태 확인 중…');
    let sent = false;
    try {
      const state = await getData('/admin/documents/revision', { collection, source: file.name });
      if (useAuthStore.getState().sessionId !== sessionId) {
        setStatus('로그인 계정이 변경되어 등록을 중단했습니다.');
        return;
      }
      if (!state?.revision) throw new Error('Missing document revision');
      if (state.revision.startsWith('deleted:') &&
          !window.confirm(file.name + ' 문서는 삭제된 상태입니다. 다시 등록해 AI 답변의 근거로 공개할까요?')) {
        setStatus('재등록을 취소했습니다.');
        return;
      }
      if (state.exists !== false && state.revision !== 'none' &&
          !window.confirm(file.name + ' 문서가 이미 있습니다. 다른 관리자의 변경 여부와 최신본을 확인했나요? 확인을 누르면 교체됩니다.')) {
        setStatus('교체를 취소했습니다.');
        return;
      }
      form.set('revision', state.writeRevision ?? state.revision);
      setStatus('등록 중…');
      sent = true;
      const data = await postData('/admin/documents/checked', form, {
        sessionId,
        headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000,
      });
      setStatus(data.source + ' 등록 완료 · ' + data.chunkCount + '개 조각');
      onRegistered?.();
    } catch (error) {
      if (error.code === 'SESSION_CHANGED') setStatus('세션이 변경되었습니다. 등록 상태를 확인하세요.');
      else if (!sent) setStatus('현재 버전을 확인하지 못해 파일을 보내지 않았습니다.');
      else if (error.status === 409) setStatus('다른 변경이 확인되어 교체를 중단했습니다. 최신본을 확인하세요.');
      else if ([400, 401, 403, 413].includes(error.status)) setStatus(getErrorMessage(error));
      else setStatus('등록 결과를 확인할 수 없습니다. 재전송하지 말고 담당자와 현재 문서 상태를 확인하세요.');
    } finally {
      if (sent) element.elements.namedItem('file').value = '';
      setBusy(false);
    }
  }

  return (
    <Card aria-label="관리자용 규정 문서 등록">
      <CardHeader icon="db" title="규정 문서 등록" action={<Badge tone="neutral">관리자</Badge>} />
      <form onSubmit={upload} className="flex flex-col gap-4">
        <p className="text-label leading-normal text-fg-muted">
          전 직원에게 공개할 자료만 등록하세요. 같은 분류와 파일명의 기존 문서는 교체됩니다.
        </p>
        <FormField label="문서 분류">
          <Select name="collection" options={DOCUMENT_COLLECTION_OPTIONS} disabled={busy} />
        </FormField>
        <FormField label="등록 파일" hint="MD, TXT, PDF · 최대 5MB" required>
          <input type="file" name="file" accept=".md,.txt,.pdf" disabled={busy} className={fileInputClasses} />
        </FormField>
        <Button type="submit" loading={busy}>등록하기</Button>
        <p role="status" className={cn('text-label text-fg', !status && 'sr-only')}>{status}</p>
      </form>
    </Card>
  );
}
