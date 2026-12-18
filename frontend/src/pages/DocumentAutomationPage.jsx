import { useAuthStore } from '../store/authStore.js';
import { ROLE } from '../constants/role.js';
import { useDocumentDraft } from '../hooks/useDocumentDraft.js';
import DocumentComposeCard from '../components/organisms/document/DocumentComposeCard.jsx';
import DocumentReviewCard from '../components/organisms/document/DocumentReviewCard.jsx';
import DocumentGuidePanel from '../components/organisms/document/DocumentGuidePanel.jsx';
import DocumentRegistrationCard from '../components/organisms/document/DocumentRegistrationCard.jsx';

export default function DocumentAutomationPage() {
  const sessionId = useAuthStore((s) => s.sessionId);
  const isAdmin = useAuthStore((s) => s.employee?.role === ROLE.ADMIN);
  const doc = useDocumentDraft();

  return (
    <main className="flex flex-col gap-6 px-1 pb-20 pt-2 md:px-2 md:pt-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-page-title font-bold leading-tight tracking-tight">문서 자동화</h1>
        <p className="text-body text-fg-muted">메모를 입력하면 AI가 문서 초안을 만들어 드려요. 검토하고 수정한 뒤 저장하세요.</p>
      </header>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-5">
          <DocumentComposeCard
            type={doc.type}
            notes={doc.notes}
            busy={doc.busy}
            error={doc.error}
            onTypeChange={doc.changeType}
            onNotesChange={doc.setNotes}
            onGenerate={doc.generate}
          />
          <DocumentReviewCard
            draft={doc.draft}
            busy={doc.busy}
            exportError={doc.exportError}
            onDraftChange={doc.setDraft}
            onSave={doc.save}
            onPrint={doc.print}
          />
          {isAdmin && <DocumentRegistrationCard key={sessionId} />}
        </div>

        <DocumentGuidePanel />
      </div>
    </main>
  );
}