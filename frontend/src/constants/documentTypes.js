export const DOCUMENT_TYPE_LABEL = { REPORT: '업무보고서', MINUTES: '회의록', NOTICE: '공지사항' };
export const DOCUMENT_TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABEL).map(([value, label]) => ({ value, label }));
export const DOCUMENT_DEFAULT_TYPE = 'REPORT';
export const DOCUMENT_NOTES_MAX = 3000;

// 관리자용 규정 문서 등록
export const DOCUMENT_COLLECTION_OPTIONS = [
  { value: 'regulation', label: '사내 규정' },
  { value: 'welfare', label: '복리후생' },
];
export const DOCUMENT_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;