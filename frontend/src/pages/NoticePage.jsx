import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import Card from '../components/atoms/Card.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import NoticeDetail from '../components/organisms/notice/NoticeDetail.jsx';
import NoticeList from '../components/organisms/notice/NoticeList.jsx';
import { ROUTES } from '../constants/routes.js';
import { usePagedList } from '../hooks/usePagedList.js';
import { getNoticePage } from '../services/noticeBoardService.js';
import { isAdmin, useAuthStore } from '../store/authStore.js';
import { cn } from '../utils/cn.js';

/*
 * 공지사항 (/notices, /notices/:noticeId). 왼쪽 목록 + 오른쪽 상세의 2단 화면입니다.
 * 주소에 공지 번호가 없으면 목록 첫 공지를 오른쪽에 보여 줍니다.
 * 좁은 화면(lg 미만)에서는 한 번에 하나만: 번호가 없으면 목록, 있으면 상세(아래 '공지 목록' 링크로 돌아감).
 * 두 주소가 같은 컴포넌트라 공지를 바꿔도 목록의 페이지 위치가 유지됩니다.
 * 관리자에게만 작성·수정·삭제 버튼이 보이고, 삭제 후에는 location.state.message로 결과를 알려 줍니다.
 */
export default function NoticePage() {
  const { noticeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const admin = useAuthStore(isAdmin);
  const list = usePagedList(getNoticePage);
  const message = location.state?.message ?? '';

  // 삭제한 공지는 목록을 다시 받기 전에도 목록·상세 어디서도 고르지 않음 (없는 공지 안내가 잠깐 뜨지 않게)
  const [deletedIds, setDeletedIds] = useState(() => new Set());
  const items = list.items.filter((notice) => !deletedIds.has(notice.id));
  const requestedId = noticeId ? Number(noticeId) : null;
  const selectedId = requestedId != null && !deletedIds.has(requestedId) ? requestedId : (items[0]?.id ?? null);
  const hasDetail = selectedId != null;
  const writeButton = admin && <Button onClick={() => navigate(ROUTES.NOTICE_NEW)}>공지 작성</Button>;

  function handleDeleted(notice, { stillShown }) {
    setDeletedIds((previous) => new Set(previous).add(notice.id));
    list.reload();
    // 응답을 기다리는 사이 다른 공지를 골랐으면 그 화면은 그대로 둠
    if (stillShown) {
      navigate(ROUTES.NOTICES, { replace: true, state: { message: `'${notice.title}' 공지를 삭제했어요.` } });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="공지사항" description="회사 소식과 안내를 확인합니다. 고정 공지가 맨 위에 보여요." action={writeButton} />

      <p role="status" className={message ? 'rounded-control bg-approved-soft px-3.5 py-3 text-label text-approved' : 'sr-only'}>
        {message}
      </p>

      <div className={cn('grid items-start gap-5', hasDetail && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]')}>
        <Card aria-label="공지 목록" className={cn('gap-3', noticeId && 'hidden lg:flex')}>
          <NoticeList
            items={items}
            totalElements={list.totalElements}
            selectedId={selectedId}
            loading={list.loading}
            error={list.error}
            page={list.page}
            totalPages={list.totalPages}
            onPageChange={list.setPage}
            onRetry={list.reload}
            emptyAction={writeButton}
          />
        </Card>

        {hasDetail && (
          <NoticeDetail noticeId={selectedId} admin={admin} onDeleted={handleDeleted} className={cn(!noticeId && 'hidden lg:flex')} />
        )}
      </div>
    </div>
  );
}
