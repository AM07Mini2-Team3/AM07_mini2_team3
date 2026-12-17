import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import Card from '../components/atoms/Card.jsx';
import ConfirmDialog from '../components/molecules/ConfirmDialog.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import SkeletonRows from '../components/organisms/common/SkeletonRows.jsx';
import NoticeForm from '../components/organisms/notice/NoticeForm.jsx';
import NoticeList from '../components/organisms/notice/NoticeList.jsx';
import { ROUTES } from '../constants/routes.js';
import { useMountedRef } from '../hooks/useMountedRef.js';
import { usePagedList } from '../hooks/usePagedList.js';
import { createNotice, getNotice, getNoticePage, updateNotice } from '../services/noticeBoardService.js';

/*
 * 공지 작성 (/notices/new) · 수정 (/notices/:noticeId/edit). 관리자 전용(AdminRoute 안).
 * 공지 화면과 같은 2단 배치: 왼쪽에 지금까지 올린 공지 목록(수정 중인 공지 강조), 오른쪽에 폼.
 * 좁은 화면(lg 미만)에서는 폼만 보여 줍니다.
 * 저장하면 상세 화면으로 이동합니다. 수정은 기존 공지를 불러온 뒤 폼을 보여 줍니다.
 * 입력을 바꾼 뒤 목록·취소로 나가려 하면 확인 창을, 새로고침·탭 닫기에는 브라우저 기본 확인을 띄웁니다.
 * 목록을 새 탭으로 여는 클릭(Ctrl/Cmd 등)은 막지 않고, 저장 중에는 목록 이동을 막습니다.
 */
export default function NoticeFormPage() {
  const { noticeId } = useParams();
  const editing = noticeId != null;
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState({ id: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [leaveTo, setLeaveTo] = useState(null); // 확인 창이 열려 있으면 나갈 주소
  const [saving, setSaving] = useState(false); // 저장 요청 중 (목록 이동 막음)
  const mountedRef = useMountedRef();
  const list = usePagedList(getNoticePage);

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

  // 입력 중 새로고침·탭 닫기
  useEffect(() => {
    if (!dirty) return undefined;
    const handleBeforeUnload = (event) => event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  async function handleSubmit(body) {
    setSaving(true);
    const response = editing ? await updateNotice(noticeId, body) : await createNotice(body);
    if (!mountedRef.current) return response;
    // 저장을 기다리는 사이 다른 화면으로 떠났으면 상세로 끌고 가지 않음
    if (response.ok) navigate(ROUTES.NOTICE_DETAIL(response.data?.id ?? noticeId), { replace: true });
    else setSaving(false); // 실패하면 다시 목록 이동 허용
    return response;
  }

  function leave(to) {
    if (dirty) setLeaveTo(to);
    else navigate(to);
  }

  function handleItemClick(event, notice) {
    // Ctrl/Cmd·Shift·Alt·가운데 클릭은 새 탭·창으로 열리므로 지금 폼이 그대로 남음 → 브라우저에 맡김
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // 저장 중에는 이동 자체를 막음 (나가도 이미 보낸 요청은 저장되므로 '버리기'를 약속할 수 없음)
    if (saving) {
      event.preventDefault();
      return;
    }
    if (!dirty) return;
    event.preventDefault();
    setLeaveTo(ROUTES.NOTICE_DETAIL(notice.id));
  }

  const handleCancel = () => leave(editing ? ROUTES.NOTICE_DETAIL(noticeId) : ROUTES.NOTICES);
  const error = loading ? null : loaded.error;
  const notice = loading ? null : loaded.data;
  const title = editing ? '공지 수정' : '공지 작성';

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={title}
        description={editing ? '저장하면 바로 모든 직원에게 수정된 내용이 보여요.' : '등록하면 바로 모든 직원에게 보여요.'}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card aria-label="공지 목록" className="hidden gap-3 lg:flex">
          <NoticeList
            items={list.items}
            totalElements={list.totalElements}
            selectedId={editing ? Number(noticeId) : null}
            loading={list.loading}
            error={list.error}
            page={list.page}
            totalPages={list.totalPages}
            onPageChange={list.setPage}
            onRetry={list.reload}
            onItemClick={handleItemClick}
          />
        </Card>

        <Card aria-label={title}>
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
              onDirtyChange={setDirty}
            />
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={leaveTo != null}
        title="작성 중인 내용을 버릴까요?"
        confirmLabel="나가기"
        tone="danger"
        onConfirm={() => navigate(leaveTo)}
        onClose={() => setLeaveTo(null)}
      >
        <p className="text-body text-fg-muted">저장하지 않은 내용은 사라져요.</p>
      </ConfirmDialog>
    </div>
  );
}
