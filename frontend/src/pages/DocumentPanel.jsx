import { downloadDraft, printMarkdown } from '../utils/documentExport.js';
import { useRef, useState } from 'react';
import { getData, postData } from '../services/http.js';
import { getErrorMessage } from '../services/apiError.js';
import { useAuthStore } from '../store/authStore.js';
import { ROLE } from '../constants/role.js';
import Button from '../components/atoms/Button.jsx';

const formats = { REPORT: '업무보고서', MINUTES: '회의록', NOTICE: '공지사항' };
const field = 'w-full rounded-lg border border-border bg-white p-3 text-sm';

function Registration() {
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
    if (!file.size || file.size > 5 * 1024 * 1024 || !/\.(md|txt|pdf)$/i.test(file.name)) {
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
    <details className="mt-5 border-t border-border pt-4 text-sm">
      <summary className="cursor-pointer font-bold">관리자용 규정 문서 등록</summary>
      <form onSubmit={upload} className="mt-3 grid gap-3">
        <p>전 직원에게 공개할 자료만 등록하세요. 같은 분류와 파일명의 기존 문서는 교체됩니다.</p>
        <select className={field} name="collection" aria-label="문서 분류" disabled={busy}>
          <option value="regulation">사내 규정</option><option value="welfare">복리후생</option>
        </select>
        <input aria-label="등록 파일" required type="file" name="file" accept=".md,.txt,.pdf" disabled={busy} />
        <button type="submit" disabled={busy} className={field}>등록하기 · 최대 5MB</button>
        <p role="status">{status}</p>
      </form>
    </details>
  );
}

export default function DocumentPanel() {
  const dialog = useRef(null);
  const currentSession = useAuthStore(s => s.sessionId);
  const admin = useAuthStore(s => s.employee?.role === ROLE.ADMIN);
  const [type, setType] = useState('REPORT');
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function generate() {
    if (busy || !notes.trim()) return;
    if (draft && !window.confirm('현재 편집한 초안을 새 결과로 교체할까요?')) return;
    setBusy(true);
    setError('');
    try {
      const result = await postData('/documents/draft', { type, notes }, { timeout: 60000 });
      setDraft(result.content);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function printDraft() {
    setError('');
    if (!printMarkdown(formats[type], draft)) {
      setError('인쇄 창을 열 수 없습니다. 이 사이트의 팝업을 허용한 뒤 다시 시도하세요.');
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => dialog.current.showModal()}>문서 자동화</Button>
      <dialog ref={dialog} aria-label="문서 자동화" className="m-auto w-[580px] max-w-[94vw] rounded-2xl p-6 backdrop:bg-black/40">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">AI 문서 초안 작성</h2>
          <button onClick={() => dialog.current.close()}>닫기</button>
        </div>
        <p className="my-3 text-sm text-fg-muted">메모가 OpenAI로 전송됩니다. 개인정보와 기밀은 제외하세요.</p>
        <select className={field} aria-label="문서 종류" value={type} disabled={busy}
          onChange={e => {
            if (draft && !window.confirm('종류를 바꾸면 현재 초안이 지워집니다. 계속할까요?')) return;
            setType(e.target.value);
            setDraft('');
          }}>
          {Object.entries(formats).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <textarea className={field + ' mt-3'} rows={5} maxLength={3000} value={notes}
          aria-label="업무 메모" placeholder="예) 12월 17일 공지 조회 테스트 완료. 내일 관리자 권한 테스트 예정."
          disabled={busy} onChange={e => setNotes(e.target.value)} />
        <div className="my-3 flex items-center justify-between text-sm">
          <span>{notes.length} / 3,000자</span>
          <Button disabled={busy || !notes.trim()} onClick={generate}>{busy ? '작성 중…' : '초안 생성'}</Button>
        </div>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <label className="text-sm font-bold">초안 검토 및 수정
          <textarea className={field + ' mt-2 font-normal'} rows={8} disabled={busy}
            value={draft} onChange={e => setDraft(e.target.value)} placeholder="날짜와 수치를 확인한 뒤 저장하세요. 페이지를 떠나면 내용이 사라집니다." />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={!draft.trim() || busy}
            onClick={() => downloadDraft(formats[type], draft, 'txt')}>TXT 저장</Button>
          <Button variant="secondary" disabled={!draft.trim() || busy}
            onClick={() => downloadDraft(formats[type], draft, 'md')}>MD 저장</Button>
          <Button disabled={!draft.trim() || busy} onClick={printDraft}>PDF 저장</Button>
        </div>
        <p className="mt-2 text-sm text-fg-muted">
          PDF는 인쇄 창에서 ‘PDF로 저장’을 선택하세요. 초안은 DB에 보관되지 않습니다.
        </p>
        {admin && <Registration key={currentSession} />}
      </dialog>
    </>
  );
}
