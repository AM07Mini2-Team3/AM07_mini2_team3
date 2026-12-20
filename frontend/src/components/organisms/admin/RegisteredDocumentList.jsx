import { useState } from 'react';
import { DOCUMENT_COLLECTION_OPTIONS } from '../../../constants/documentTypes.js';
import { deleteDocument, withBaseDocuments } from '../../../services/adminDocumentService.js';
import { cn } from '../../../utils/cn.js';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import Icon from '../../atoms/Icon.jsx';
import ConfirmDialog from '../../molecules/ConfirmDialog.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import SkeletonRows from '../common/SkeletonRows.jsx';

const collectionLabel = (value) => DOCUMENT_COLLECTION_OPTIONS.find((o) => o.value === value)?.label ?? value;

/** 삭제 실패 코드별 안내. 409·404는 목록이 바뀐 것이라 다시 불러옵니다. */
const DELETE_FAILURE = {
  DOCUMENT_CHANGED: '그사이 문서가 다시 등록되어 삭제하지 않았어요. 목록을 새로 불러왔어요.',
  DOCUMENT_NOT_FOUND: '이미 삭제된 문서예요. 목록을 새로 불러왔어요.',
};

/**
 * 등록된 규정 문서 목록 (규정 문서 화면 왼쪽).
 * 서버 목록(GET /admin/documents)에 기본 규정 문서 중 빠진 것을 "없음"으로 더해 보여 주고, 문서마다 삭제할 수 있습니다.
 * 삭제는 목록에서 받은 revision을 함께 보내서, 다른 관리자가 그사이 다시 올린 문서는 지우지 않습니다.
 *
 * @param {object} props
 * @param {import('../../../types.js').ApiResult | null} props.result listDocuments() 결과
 * @param {boolean} props.loading
 * @param {() => void} props.onReload 목록 다시 불러오기
 */
export default function RegisteredDocumentList({ result, loading, onReload, readOnly = false }) {
  const [target, setTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');

  const rows = result?.ok ? withBaseDocuments(result.data ?? []) : [];
  const registered = rows.filter((doc) => !doc.missing);
  const missingBase = rows.filter((doc) => doc.missing).length;
  const chunks = registered.reduce((sum, doc) => sum + doc.chunkCount, 0);

  async function confirmDelete() {
    if (!target || deleting) return;
    setDeleting(true);
    const outcome = await deleteDocument(target);
    setDeleting(false);
    setTarget(null);
    if (outcome.ok) setNotice(`${target.source} 문서를 삭제했어요. 이제 AI 도우미가 이 문서로 답하지 않아요.`);
    else setNotice(DELETE_FAILURE[outcome.code] ?? outcome.message);
    if (outcome.ok || DELETE_FAILURE[outcome.code]) onReload();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-section-title font-semibold">
          등록된 문서
          {result?.ok && (
            <span className="rounded-full bg-primary-soft px-2 text-label font-semibold text-primary-strong tabular-nums">
              {registered.length}
            </span>
          )}
        </h2>
        <Button variant="ghost" size="sm" onClick={onReload} disabled={loading}>
          새로고침
        </Button>
      </div>
      <p className="text-label leading-normal text-fg-muted">
        {readOnly ? '체험용 예시입니다. 운영 문서와 연결되지 않습니다.' : result?.ok
          ? `AI 도우미가 조각 ${chunks}개에서 답변 근거를 찾아요.`
          : 'AI 도우미가 답변 근거로 쓰는 문서예요.'}
        {missingBase > 0 && ' 기본 규정 문서가 빠져 있으면 규정 질문에 답하지 못해요.'}
      </p>

      <div role="status" className={cn(!notice && 'sr-only')}>
        {notice && <p className="rounded-control bg-surface-muted px-3 py-2 text-label text-fg-secondary">{notice}</p>}
      </div>

      {loading && !result ? (
        <SkeletonRows rows={3} />
      ) : result && !result.ok ? (
        <ErrorMessage message={result.message} />
      ) : rows.length === 0 ? (
        <p className="px-3 py-6 text-center text-body text-fg-muted">등록된 문서가 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-0.5" aria-busy={loading || undefined}>
          {rows.map((doc) => (
            <DocumentRow readOnly={readOnly} key={`${doc.collection}/${doc.source}`} doc={doc} onDelete={() => setTarget(doc)} />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={target != null}
        title="문서를 삭제할까요?"
        confirmLabel="삭제하기"
        tone="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setTarget(null)}
      >
        <p className="text-body text-fg-muted">
          {target?.source} ({collectionLabel(target?.collection)}) 조각 {target?.chunkCount}개를 지워요.
          삭제하면 AI 도우미가 이 문서로 답하지 않고, 같은 파일을 다시 등록하면 돌아와요.
        </p>
      </ConfirmDialog>
    </>
  );
}

function DocumentRow({ doc, onDelete, readOnly }) {
  return (
    <li className="flex items-center gap-3 rounded-control px-3 py-2.5 hover:bg-surface-muted">
      <Icon name="doc" size={18} className={cn('shrink-0', doc.missing ? 'text-fg-muted' : 'text-primary')} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-body font-medium" title={doc.source}>{doc.source}</span>
          {doc.base && <Badge tone="neutral" className="shrink-0">기본</Badge>}
        </span>
        <span className="text-caption text-fg-muted">
          {collectionLabel(doc.collection)}
          {!doc.missing && ` · 조각 ${doc.chunkCount}개`}
        </span>
      </span>
      {readOnly ? <Badge tone="neutral">읽기 전용</Badge> : doc.missing ? (
        <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-tag bg-pending-soft px-2 py-[3px] text-caption font-medium text-pending">
          없음
        </span>
      ) : (
        <Button variant="ghost" size="sm" onClick={onDelete} aria-label={`${doc.source} 삭제`}>
          삭제
        </Button>
      )}
    </li>
  );
}
