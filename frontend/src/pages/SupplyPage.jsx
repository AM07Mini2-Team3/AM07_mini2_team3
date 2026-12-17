import { useState } from 'react';
import Card from '../components/atoms/Card.jsx';
import CardHeader from '../components/molecules/CardHeader.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import SupplyForm from '../components/organisms/supply/SupplyForm.jsx';
import SupplyList from '../components/organisms/supply/SupplyList.jsx';
import { usePagedList } from '../hooks/usePagedList.js';
import { cancelSupplyRequest, getMySupplyRequests, requestSupply } from '../services/supplyRequestService.js';
import { refreshPendingCounts } from '../store/pendingCountStore.js';

/* 비품 신청 (/supplies): 신청 폼 + 내 신청 목록. 구성은 휴가 신청 화면과 같습니다. */
export default function SupplyPage() {
  const list = usePagedList(getMySupplyRequests);
  const [cancelingId, setCancelingId] = useState(null);
  const [notice, setNotice] = useState({ message: '', tone: 'info' });

  async function handleSubmit(body) {
    const result = await requestSupply(body);
    if (result.ok) {
      setNotice({ message: '', tone: 'info' });
      list.resetToFirst();
      refreshPendingCounts();
    }
    return result;
  }

  async function handleCancel(supply) {
    const label = `${supply.itemName} ${supply.quantity}개`;
    if (!window.confirm(`${label} 신청을 취소할까요?`)) return;

    setCancelingId(supply.id);
    const result = await cancelSupplyRequest(supply.id);
    setCancelingId(null);
    setNotice(result.ok ? { message: `${label} 신청을 취소했어요.`, tone: 'info' } : { message: result.message, tone: 'error' });
    list.reload(); // 실패(이미 처리됨 등)해도 최신 상태로 맞춤
    refreshPendingCounts();
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="비품 신청" description="필요한 비품을 신청하고 처리 상태를 확인합니다. 승인 전에는 직접 취소할 수 있어요." />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card aria-labelledby="supply-form-title">
          <h2 id="supply-form-title" className="text-section-title font-semibold">새 신청</h2>
          <SupplyForm onSubmit={handleSubmit} />
        </Card>

        <Card aria-label="내 비품 신청 목록">
          <CardHeader icon="list" title="내 신청 목록" />
          <SupplyList
            items={list.items}
            loading={list.loading}
            error={list.error}
            status={list.status}
            onStatusChange={(status) => {
              setNotice({ message: '', tone: 'info' });
              list.setStatus(status);
            }}
            page={list.page}
            totalPages={list.totalPages}
            onPageChange={list.setPage}
            onRetry={list.reload}
            onCancel={handleCancel}
            cancelingId={cancelingId}
            message={notice.message}
            messageTone={notice.tone}
          />
        </Card>
      </div>
    </div>
  );
}
