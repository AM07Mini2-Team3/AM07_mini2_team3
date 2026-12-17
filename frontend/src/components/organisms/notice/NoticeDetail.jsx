import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes.js';
import { useMountedRef } from '../../../hooks/useMountedRef.js';
import { deleteNotice, getNotice } from '../../../services/noticeBoardService.js';
import { cn } from '../../../utils/cn.js';
import { formatDate } from '../../../utils/dateFormat.js';
import Badge from '../../atoms/Badge.jsx';
import Button from '../../atoms/Button.jsx';
import Card from '../../atoms/Card.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import SkeletonRows from '../common/SkeletonRows.jsx';

/**
 * 공지 상세 카드 (공지 화면 오른쪽). noticeId가 바뀌면 다시 불러옵니다.
 * 관리자에게만 수정·삭제 버튼이 보이고, 없는 공지(404)면 안내만 보여 줍니다.
 *
 * @param {object} props
 * @param {number | string} props.noticeId
 * @param {boolean} props.admin
 * @param {(notice: import('../../../services/noticeBoardService.js').Notice, info: { stillShown: boolean }) => void} props.onDeleted
 *   삭제 성공 후 (목록 갱신·이동은 페이지가 함). stillShown: 응답이 왔을 때도 그 공지를 보고 있었는지
 * @param {string} [props.className]
 */
export default function NoticeDetail({ noticeId, admin, onDeleted, className }) {
  const navigate = useNavigate();
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const [deletingId, setDeletingId] = useState(null); // 삭제 요청 중인 공지 (다른 공지로 바꾸면 그 공지 버튼은 그대로)
  const [actionError, setActionError] = useState('');
  const mountedRef = useMountedRef();
  // 삭제 응답이 왔을 때 지금 보고 있는 공지가 삭제 대상인지 확인하는 용도 (응답 처리는 렌더 밖이라 ref로 읽음)
  const shownIdRef = useRef(noticeId);
  useEffect(() => {
    shownIdRef.current = noticeId;
  }, [noticeId]);

  const key = `${noticeId}|${version}`;
  const loading = result.key !== key;

  useEffect(() => {
    let alive = true;
    getNotice(noticeId).then((response) => {
      if (alive) setResult({ key, data: response.ok ? response.data : null, error: response.ok ? null : response });
    });
    return () => {
      alive = false;
    };
  }, [noticeId, key]);

  // 다른 공지로 바뀌면 이전 공지의 삭제 오류는 지움 (렌더 중 이전 값과 비교해 초기화)
  const [shownId, setShownId] = useState(noticeId);
  if (shownId !== noticeId) {
    setShownId(noticeId);
    setActionError('');
  }

  async function handleDelete() {
    const notice = result.data;
    if (!window.confirm(`'${notice.title}' 공지를 삭제할까요? 삭제하면 되돌릴 수 없어요.`)) return;
    setDeletingId(notice.id);
    setActionError('');
    const response = await deleteNotice(notice.id);
    // 삭제를 기다리는 사이 다른 화면으로 떠났으면 그 화면을 그대로 둠
    if (!mountedRef.current) return;
    setDeletingId((current) => (current === notice.id ? null : current));
    // 기다리는 사이 목록에서 다른 공지를 골랐으면 그 공지 화면은 건드리지 않음 (목록 반영은 페이지가 함)
    const stillShown = shownIdRef.current === notice.id;
    if (response.ok) onDeleted(notice, { stillShown });
    else if (stillShown) setActionError(response.message);
  }

  const notice = loading ? null : result.data;
  const error = loading ? null : result.error;
  const deleting = notice != null && deletingId === notice.id;

  return (
    <Card as="article" aria-busy={loading || undefined} aria-labelledby={notice ? 'notice-title' : undefined} className={cn('gap-5', className)}>
      {loading && <SkeletonRows rows={6} />}

      {error && (
        <div className="flex flex-col items-start gap-2">
          <ErrorMessage
            message={error.status === 404 ? '공지를 찾을 수 없어요. 삭제되었거나 주소가 잘못되었을 수 있어요.' : error.message}
            className="w-full"
          />
          {error.status !== 404 && (
            <Button variant="ghost" size="sm" onClick={() => setVersion((v) => v + 1)}>다시 시도</Button>
          )}
        </div>
      )}

      {notice && (
        <>
          <header className="flex flex-col gap-3 border-b border-border pb-5">
            <div className="flex flex-wrap items-center gap-2">
              {notice.pinned && <Badge>고정</Badge>}
              <span className="text-caption text-fg-muted">{formatDate(notice.createdAt)}</span>
              {admin && (
                <div className="ml-auto flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => navigate(ROUTES.NOTICE_EDIT(notice.id))} disabled={deleting}>수정</Button>
                  <Button variant="danger" size="sm" onClick={handleDelete} loading={deleting}>삭제</Button>
                </div>
              )}
            </div>
            <h2 id="notice-title" className="text-page-title font-bold tracking-tight break-words">{notice.title}</h2>
            <ErrorMessage message={actionError} />
          </header>

          <p className="whitespace-pre-wrap break-words text-body leading-relaxed">{notice.content}</p>
        </>
      )}

      {/* 좁은 화면에서는 상세만 보이므로 목록으로 돌아가는 링크를 둠 */}
      <div className="border-t border-border pt-4 lg:hidden">
        <Link to={ROUTES.NOTICES} className="inline-flex items-center gap-1 text-label font-medium text-fg-muted hover:text-primary">
          <ChevronLeft size={16} aria-hidden="true" />
          공지 목록
        </Link>
      </div>
    </Card>
  );
}
