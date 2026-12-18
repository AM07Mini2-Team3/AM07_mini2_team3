import { DOCUMENT_NOTES_MAX, DOCUMENT_TYPE_OPTIONS } from '../../../constants/documentTypes.js';
import Card from '../../atoms/Card.jsx';
import Button from '../../atoms/Button.jsx';
import Select from '../../atoms/Select.jsx';
import Textarea from '../../atoms/Textarea.jsx';
import CardHeader from '../../molecules/CardHeader.jsx';
import FormField from '../../molecules/FormField.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';

export default function DocumentComposeCard({ type, notes, busy, error, onTypeChange, onNotesChange, onGenerate }) {
  return (
    <Card aria-label="초안 작성">
      <CardHeader icon="sparkle" title="초안 작성" />

      <p className="rounded-control bg-pending-soft px-3.5 py-3 text-label leading-normal text-pending">
        메모가 OpenAI로 전송됩니다. 개인정보와 기밀은 제외하세요.
      </p>

      <FormField label="문서 종류">
        <Select options={DOCUMENT_TYPE_OPTIONS} value={type} disabled={busy} onChange={(e) => onTypeChange(e.target.value)} />
      </FormField>

      <FormField label="업무 메모" required>
        <Textarea
          rows={6}
          maxLength={DOCUMENT_NOTES_MAX}
          value={notes}
          disabled={busy}
          placeholder="예) 12월 17일 공지 조회 테스트 완료. 내일 관리자 권한 테스트 예정."
          onChange={(e) => onNotesChange(e.target.value)}
        />
      </FormField>

      <div className="flex items-center justify-between gap-3">
        <span className="text-label text-fg-muted">
          {notes.length} / {DOCUMENT_NOTES_MAX.toLocaleString()}자
        </span>
        <Button loading={busy} disabled={!notes.trim()} onClick={onGenerate}>
          {busy ? '작성 중…' : '초안 생성'}
        </Button>
      </div>

      <ErrorMessage message={error} />
    </Card>
  );
}