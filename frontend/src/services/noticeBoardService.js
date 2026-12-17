import client, { callApi } from './client.js';

/**
 * 공지사항 화면 API (/api/notices)
 * 모든 함수는 ApiResult({ ok, data } / { ok: false, code, message, fieldErrors })를 돌려주고 예외를 던지지 않습니다.
 * 등록·수정·삭제는 관리자만 가능합니다(서버가 403으로 막음).
 *
 * 홈 화면 미리보기(noticeService.js)는 최근 3건만 배열로 쓰고, 이 파일은 페이지 정보가 필요한 공지 화면용입니다.
 */

/**
 * @typedef {object} Notice
 * @property {number} id
 * @property {string} title
 * @property {string} content
 * @property {boolean} pinned 상단 고정
 * @property {string} createdAt 'YYYY-MM-DDTHH:mm:ss'
 */

/**
 * 공지 목록 (고정 공지 먼저, 그다음 최신순). PageResponse: content, totalElements, totalPages, number, size
 * usePagedList에서 그대로 쓰도록 { page, size }를 받습니다.
 * @param {{ page?: number, size?: number }} [query]
 */
export function getNoticePage({ page = 0, size = 10 } = {}) {
  return callApi(client.get('/notices', { params: { page, size } }));
}

/** 공지 상세 @param {number | string} id */
export function getNotice(id) {
  return callApi(client.get(`/notices/${id}`));
}

/** @typedef {{ title: string, content: string, pinned: boolean }} NoticeBody */

/** 공지 등록 (관리자) @param {NoticeBody} body */
export function createNotice(body) {
  return callApi(client.post('/notices', body));
}

/** 공지 수정 (관리자) @param {number | string} id @param {NoticeBody} body */
export function updateNotice(id, body) {
  return callApi(client.put(`/notices/${id}`, body));
}

/** 공지 삭제 (관리자) @param {number | string} id */
export function deleteNotice(id) {
  return callApi(client.delete(`/notices/${id}`));
}
