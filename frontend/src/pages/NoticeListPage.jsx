import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import Card from '../components/atoms/Card.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import NoticeList from '../components/organisms/notice/NoticeList.jsx';
import { ROUTES } from '../constants/routes.js';
import { usePagedList } from '../hooks/usePagedList.js';
import { getNoticePage } from '../services/noticeBoardService.js';
import { isAdmin, useAuthStore } from '../store/authStore.js';

/*
 * 공지사항 목록 (/notices). 모든 직원이 보고, 관리자에게만 작성 버튼이 보입니다.
 * 삭제 후 돌아오면 location.state.message로 결과를 알려 줍니다.
 */
export default function NoticeListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const admin = useAuthStore(isAdmin);
  const list = usePagedList(getNoticePage);
  const message = location.state?.message ?? '';

  const writeButton = admin && <Button onClick={() => navigate(ROUTES.NOTICE_NEW)}>공지 작성</Button>;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="공지사항" description="회사 소식과 안내를 확인합니다. 고정 공지가 맨 위에 보여요." action={writeButton} />

      <p role="status" className={message ? 'rounded-control bg-approved-soft px-3.5 py-3 text-label text-approved' : 'sr-only'}>
        {message}
      </p>

      <Card aria-label="공지 목록">
        <NoticeList
          items={list.items}
          loading={list.loading}
          error={list.error}
          page={list.page}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          onRetry={list.reload}
          emptyAction={writeButton}
        />
      </Card>
    </div>
  );
}
