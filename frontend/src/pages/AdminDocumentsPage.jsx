import Card from '../components/atoms/Card.jsx';
import PageHeader from '../components/molecules/PageHeader.jsx';
import RegisteredDocumentList from '../components/organisms/admin/RegisteredDocumentList.jsx';
import DocumentRegistrationCard from '../components/organisms/document/DocumentRegistrationCard.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { listDocuments } from '../services/adminDocumentService.js';
import { useAuthStore } from '../store/authStore.js';


/*
 * 규정 문서 관리 (/admin/documents, 관리자 전용). 공지 화면처럼 왼쪽 확인 + 오른쪽 등록의 2단 화면입니다.
 * 여기 올린 문서는 AI 도우미(RAG)가 답변 근거로 씁니다. 문서 자동화(초안 생성)와는 다른 기능이라 관리자 메뉴로 분리했습니다.
 * 왼쪽은 등록된 문서 목록(삭제 가능), 오른쪽은 등록 카드(DocumentRegistrationCard)이고, 등록이 끝나면 목록을 다시 불러옵니다. 좁은 화면(lg 미만)에서는 위아래로 이어집니다.
 */
export default function AdminDocumentsPage() {
  const sessionId = useAuthStore((s) => s.sessionId);
  const documents = useAsync(listDocuments);
  const demo = useAuthStore((s) => s.employee?.adminDemo);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="규정 문서"
        description={demo ? '관리자 체험에서는 예시 목록만 볼 수 있어요. 등록과 삭제는 제한됩니다.'
          : '여기 올린 사내 규정·복리후생 문서를 AI 도우미가 바로 답변 근거로 사용해요. 같은 분류와 파일명으로 올리면 교체됩니다.'}
      />

      <div className={demo ? 'grid' : 'grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'}>
        <Card aria-label="등록된 규정 문서" className="gap-3">
          <RegisteredDocumentList readOnly={demo} result={documents.data} loading={documents.loading} onReload={documents.reload} />
        </Card>
        {/* 계정이 바뀌면 입력 중인 파일·상태를 비움 */}
        {!demo && <DocumentRegistrationCard key={sessionId} onRegistered={documents.reload} />}
      </div>
    </div>
  );
}
