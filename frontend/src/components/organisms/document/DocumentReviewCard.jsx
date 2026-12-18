import Card from '../../atoms/Card.jsx';
import Button from '../../atoms/Button.jsx';
import Textarea from '../../atoms/Textarea.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';
import FormField from '../../molecules/FormField.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import SkeletonRows from '../common/SkeletonRows.jsx';

export default function DocumentReviewCard({ draft, busy, exportError, onDraftChange, onSave, onPrint }) {
  const canExport = draft.trim().length > 0 && !busy;

  return (
    <Card aria-label="초안 검토 및 수정">
      <CardHeader icon="doc" title="초안 검토 및 수정" />

      {busy ? (
        <>
          <SkeletonRows rows={8} />
          <span className="sr-only" role="status">초안을 작성하고 있어요…</span>
        </>
      ) : (
        <FormField label="초안 내용" hint="날짜와 수치를 확인한 뒤 저장하세요. 페이지를 떠나면 내용이 사라집니다.">
          <Textarea
            rows={14}
            value={draft}
            placeholder="생성된 초안이 여기에 표시돼요. 직접 작성하거나 수정할 수도 있어요."
            onChange={(e) => onDraftChange(e.target.value)}
          />
        </FormField>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!canExport} onClick={() => onSave('txt')}>TXT 저장</Button>
        <Button variant="secondary" disabled={!canExport} onClick={() => onSave('md')}>MD 저장</Button>
        <Button disabled={!canExport} onClick={onPrint}>PDF 저장</Button>
      </div>

      <ErrorMessage message={exportError} />

      <p className="text-caption text-fg-muted">
        PDF는 인쇄 창에서 ‘PDF로 저장’을 선택하세요. 초안은 DB에 보관되지 않습니다.
      </p>
    </Card>
  );
}