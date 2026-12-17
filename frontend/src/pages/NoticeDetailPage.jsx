import { ChevronLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Badge from '../components/atoms/Badge.jsx';
import Button from '../components/atoms/Button.jsx';
import Card from '../components/atoms/Card.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import SkeletonRows from '../components/organisms/common/SkeletonRows.jsx';
import { ROUTES } from '../constants/routes.js';
import { useMountedRef } from '../hooks/useMountedRef.js';
import { deleteNotice, getNotice } from '../services/noticeBoardService.js';
import { isAdmin, useAuthStore } from '../store/authStore.js';
import { formatDate } from '../utils/dateFormat.js';

/*
 * 공지 상세 (/notices/:noticeId). 관리자에게만 수정·삭제 버튼이 보입니다.
 * 없는 공지(404)면 안내와 함께 목록으로 돌아갈 수 있게 합니다.
 */
export default function NoticeDetailPage() {
  const { noticeId } = useParams();
  const navigate = useNavigate();
  const admin = useAuthStore(isAdmin);
  const [result, setResult] = useState({ id: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');
  const mountedRef = useMountedRef();

  const key = `${noticeId}|${version}`;
  const loading = result.id !== key;

  useEffect(() => {
    let alive = true;
    getNotice(noticeId).then((response) => {
      if (alive) setResult({ id: key, data: response.ok ? response.data : null, error: response.ok ? null : response });
    });
    return () => {
      alive = false;
    };
  }, [noticeId, key]);

  async function handleDelete() {
    const notice = result.data;
    if (!window.confirm(`'${notice.title}' 공지를 삭제할까요? 삭제하면 되돌릴 수 없어요.`)) return;
    setDeleting(true);
    setActionError('');
    const response = await deleteNotice(notice.id);
    // 삭제를 기다리는 사이 '공지 목록' 등으로 떠났으면 그 화면을 그대로 둠
    if (!mountedRef.current) return;
    if (response.ok) {
      navigate(ROUTES.NOTICES, { replace: true, state: { message: `'${notice.title}' 공지를 삭제했어요.` } });
      return;
    }
    setDeleting(false);
    setActionError(response.message);
  }

  const notice = loading ? null : result.data;
  const error = loading ? null : result.error;

  return (
    <div className="flex flex-col gap-5">
      <Link to={ROUTES.NOTICES} className="flex items-center gap-1 self-start text-label font-medium text-fg-muted hover:text-primary">
        <ChevronLeft size={16} aria-hidden="true" />
        공지 목록
      </Link>

      <Card as="article" aria-busy={loading || undefined} aria-labelledby={notice ? 'notice-title' : undefined}>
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
            <header className="flex flex-col gap-2 border-b border-border pb-4">
              <div className="flex flex-wrap items-center gap-2">
                {notice.pinned && <Badge>고정</Badge>}
                <span className="text-caption text-fg-muted">{formatDate(notice.createdAt)}</span>
              </div>
              <h1 id="notice-title" className="text-page-title font-bold tracking-tight break-words">{notice.title}</h1>
            </header>

            <p className="whitespace-pre-wrap break-words text-body leading-relaxed">{notice.content}</p>

            {admin && (
              <div className="flex flex-col gap-2 border-t border-border pt-4">
                <ErrorMessage message={actionError} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" onClick={() => navigate(ROUTES.NOTICE_EDIT(notice.id))} disabled={deleting}>수정</Button>
                  <Button variant="danger" onClick={handleDelete} loading={deleting}>삭제</Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
