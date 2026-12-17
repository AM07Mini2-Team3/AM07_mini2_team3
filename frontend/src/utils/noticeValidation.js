/**
 * 공지 등록·수정 입력 검증 (백엔드 NoticeRequest 규칙과 같게)
 * 내용은 서버에 길이 제한이 없지만 DB 칸(TEXT)을 넘지 않도록 화면에서 5,000자로 막습니다.
 */

export const NOTICE_TITLE_MAX = 100;
export const NOTICE_CONTENT_MAX = 5000;

/**
 * @param {{ title: string, content: string }} values
 * @returns {Record<string, string>} 칸 이름 → 오류 문구
 */
export function getNoticeFormErrors({ title, content }) {
  const errors = {};
  const trimmedTitle = title.trim();
  if (!trimmedTitle) errors.title = '공지 제목을 입력해 주세요.';
  else if (trimmedTitle.length > NOTICE_TITLE_MAX) errors.title = `공지 제목은 ${NOTICE_TITLE_MAX}자 이하로 입력해 주세요.`;
  const trimmedContent = content.trim();
  if (!trimmedContent) errors.content = '공지 내용을 입력해 주세요.';
  else if (trimmedContent.length > NOTICE_CONTENT_MAX) errors.content = `공지 내용은 ${NOTICE_CONTENT_MAX.toLocaleString()}자 이하로 입력해 주세요.`;
  return errors;
}
