import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import Card from '../components/atoms/Card.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import SkeletonRows from '../components/organisms/common/SkeletonRows.jsx';
import NoticeForm from '../components/organisms/notice/NoticeForm.jsx';
import { ROUTES } from '../constants/routes.js';
import { useMountedRef } from '../hooks/useMountedRef.js';
import { createNotice, getNotice, updateNotice } from '../services/noticeBoardService.js';

/*
 * 공지 작성 (/notices/new) · 수정 (/notices/:noticeId/edit). 관리자 전용(AdminRoute 안).
 * 저장하면 상세 화면으로 이동합니다. 수정은 기존 공지를 불러온 뒤 폼을 보여 줍니다.
 */
export default function NoticeFormPage() {
  const { noticeId } = useParams();
  const editing = noticeId != null;
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState({ id: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const mountedRef = useMountedRef();

  const key = `${noticeId}|${version}`;
  const loading = editing && loaded.id !== key;

  useEffect(() => {
    if (!editing) return undefined;
    let alive = true;
    getNotice(noticeId).then((response) => {
      if (alive) setLoaded({ id: key, data: response.ok ? response.data : null, error: response.ok ? null : response });
    });
    return () => {
      alive = false;
    };
  }, [editing, noticeId, key]);

  async function handleSubmit(body) {
    const response = editing ? await updateNotice(noticeId, body) : await createNotice(body);
    // 저장을 기다리는 사이 다른 화면으로 떠났으면 상세로 끌고 가지 않음
    if (response.ok && mountedRef.current) navigate(ROUTES.NOTICE_DETAIL(response.data?.id ?? noticeId), { replace: true });
    return response;
  }

  const handleCancel = () => navigate(editing ? ROUTES.NOTICE_DETAIL(noticeId) : ROUTES.NOTICES);
  const error = loading ? null : loaded.error;
  const notice = loading ? null : loaded.data;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={editing ? '공지 수정' : '공지 작성'}
        description={editing ? '저장하면 바로 모든 직원에게 수정된 내용이 보여요.' : '등록하면 바로 모든 직원에게 보여요.'}
      />

      <Card aria-label={editing ? '공지 수정' : '공지 작성'} className="max-w-3xl">
        {loading && <SkeletonRows rows={6} />}
        {error && (
          <div className="flex flex-col items-start gap-2">
            <ErrorMessage message={error.status === 404 ? '수정할 공지를 찾을 수 없어요.' : error.message} className="w-full" />
            {error.status !== 404 && <Button variant="ghost" size="sm" onClick={() => setVersion((v) => v + 1)}>다시 시도</Button>}
          </div>
        )}
        {(!editing || notice) && (
          <NoticeForm
            key={notice?.id ?? 'new'}
            initialValues={notice ? { title: notice.title, content: notice.content, pinned: Boolean(notice.pinned) } : undefined}
            submitLabel={editing ? '수정 저장' : '공지 등록'}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        )}
      </Card>
    </div>
  );
}
