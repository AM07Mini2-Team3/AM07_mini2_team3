import { useEffect, useState } from 'react';
import { postData } from '../services/http.js';
import { getErrorMessage } from '../services/apiError.js';
import { downloadDraft, printMarkdown } from '../utils/documentExport.js';
import { DOCUMENT_DEFAULT_TYPE, DOCUMENT_TYPE_LABEL } from '../constants/documentTypes.js';

export function useDocumentDraft() {
  const [type, setType] = useState(DOCUMENT_DEFAULT_TYPE);
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [exportError, setExportError] = useState('');
  const label = DOCUMENT_TYPE_LABEL[type];

  // 작성한 초안이 있으면 새로고침·탭 닫기 전에 브라우저 경고를 띄웁니다
  // (앱 안의 메뉴 이동은 막지 못합니다)
  useEffect(() => {
    if (!draft.trim()) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft]);

  async function generate() {
    if (busy || !notes.trim()) return;
    if (draft && !window.confirm('현재 편집한 초안을 새 결과로 교체할까요?')) return;
    setBusy(true);
    setError('');
    setExportError('');
    try {
      const result = await postData('/documents/draft', { type, notes }, { timeout: 60000 });
      setDraft(result.content);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function changeType(next) {
    if (draft && !window.confirm('종류를 바꾸면 현재 초안이 지워집니다. 계속할까요?')) return;
    setType(next);
    setDraft('');
  }

  function save(extension) {
    downloadDraft(label, draft, extension);
  }

  function print() {
    setExportError('');
    if (!printMarkdown(label, draft)) {
      setExportError('인쇄 창을 열 수 없습니다. 이 사이트의 팝업을 허용한 뒤 다시 시도하세요.');
    }
  }

  return { type, notes, draft, busy, error, exportError, setNotes, setDraft, changeType, generate, save, print };
}