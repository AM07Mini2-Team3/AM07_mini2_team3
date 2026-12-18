import client, { callApi } from './client.js';

/**
 * 관리자 규정 문서 API (/api/admin/documents)
 * 모든 함수는 ApiResult({ ok, data } / { ok: false, status, code, message })를 돌려주고 예외를 던지지 않습니다.
 * 등록(업로드)은 DocumentRegistrationCard가 직접 부릅니다.
 */

/**
 * @typedef {object} RegisteredDocument
 * @property {'regulation' | 'welfare'} collection 문서 분류
 * @property {string} source 파일명 (같은 분류·파일명이면 교체됨)
 * @property {number} chunkCount AI 도우미가 검색하는 조각 수
 * @property {string} revision 지금 버전 (삭제할 때 그대로 보내서, 그사이 바뀐 문서는 지우지 않음)
 */

/**
 * 처음부터 AI 도우미가 쓰도록 준비한 기본 규정 문서 (backend/src/main/resources/docs).
 * 분류는 백엔드 RagDocumentLoader와 같습니다. (복리후생만 welfare)
 * 목록에 없으면 "없음"으로 보여 줘서, 규정 질문에 답하지 못하는 상태를 바로 알 수 있게 합니다.
 */
export const BASE_DOCUMENTS = [
  { collection: 'regulation', source: '01_취업규칙.md' },
  { collection: 'regulation', source: '02_비품관리규정.md' },
  { collection: 'welfare', source: '03_복리후생안내.md' },
];

/**
 * 등록된 문서 전체 (GET /admin/documents)
 * 응답 data: RegisteredDocument[] (분류·파일명 순)
 */
export function listDocuments() {
  return callApi(client.get('/admin/documents'));
}

/**
 * 문서 삭제 (DELETE /admin/documents?collection&source&revision)
 * 목록에서 받은 revision과 지금 버전이 다르면 지우지 않고 409(DOCUMENT_CHANGED),
 * 이미 지워졌으면 404(DOCUMENT_NOT_FOUND)를 돌려줍니다.
 * @param {Pick<RegisteredDocument, 'collection' | 'source' | 'revision'>} doc
 */
export function deleteDocument({ collection, source, revision }) {
  return callApi(client.delete('/admin/documents', { params: { collection, source, revision } }));
}

const keyOf = (doc) => `${doc.collection}/${doc.source}`;

/**
 * 화면에 보여 줄 줄: 등록된 문서 + 목록에 없는 기본 문서("없음")
 * @param {RegisteredDocument[]} documents
 * @returns {Array<RegisteredDocument & { base: boolean, missing: boolean }>}
 */
export function withBaseDocuments(documents) {
  const baseKeys = new Set(BASE_DOCUMENTS.map(keyOf));
  const registered = new Set(documents.map(keyOf));
  const missing = BASE_DOCUMENTS.filter((doc) => !registered.has(keyOf(doc)))
    .map((doc) => ({ ...doc, chunkCount: 0, revision: '', base: true, missing: true }));
  return [
    ...missing,
    ...documents.map((doc) => ({ ...doc, base: baseKeys.has(keyOf(doc)), missing: false })),
  ];
}
