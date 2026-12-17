import client, { callApi } from './client.js';

/*
 * 관리자 승인 API (관리자만, 아니면 403)
 * 목록은 상태 하나씩 조회하며, 상태를 빼면 백엔드 기본값 PENDING(승인 대기)
 * 승인·반려는 PENDING만 가능하고, 이미 처리된 신청이면 409(INVALID_STATUS)
 */

/** @param {{ status?: string, page?: number, size?: number }} [query] size는 1~50 */
export function getAdminLeaveRequests({ status = 'PENDING', page = 0, size = 10 } = {}) {
  return callApi(client.get('/admin/leaves', { params: { status, page, size } }));
}

/** @param {{ status?: string, page?: number, size?: number }} [query] size는 1~50 */
export function getAdminSupplyRequests({ status = 'PENDING', page = 0, size = 10 } = {}) {
  return callApi(client.get('/admin/supplies', { params: { status, page, size } }));
}

const PAGE_SIZE_MAX = 50; // 백엔드 목록 size 최대값
const PAGE_LIMIT = 20; // 전체 조회 안전장치 (최대 1000건)

/**
 * 한 상태의 신청을 페이지 끝까지 받아 배열로 합칩니다.
 * 관리자 목록 API는 신청일 최신순 고정이라, 다른 순서로 보거나 캘린더에 그릴 때 전체를 받아 화면에서 정렬합니다.
 * @returns {Promise<import('../types.js').ApiResult>} 성공 data는 신청 배열
 */
async function getAll(getPage, status) {
  const items = [];
  for (let page = 0; page < PAGE_LIMIT; page += 1) {
    const result = await getPage({ status, page, size: PAGE_SIZE_MAX });
    if (!result.ok) return result;
    items.push(...(result.data?.content ?? []));
    if (page + 1 >= (result.data?.totalPages ?? 0)) break;
  }
  return { ok: true, data: items };
}

/** 한 상태의 휴가 신청 전체 @param {string} status */
export function getAllAdminLeaveRequests(status) {
  return getAll(getAdminLeaveRequests, status);
}

/** 한 상태의 비품 신청 전체 @param {string} status */
export function getAllAdminSupplyRequests(status) {
  return getAll(getAdminSupplyRequests, status);
}

/** 휴가 승인 (서버가 직원의 사용 휴가를 함께 반영) @param {number} id */
export function approveLeave(id) {
  return callApi(client.patch(`/admin/leaves/${id}/approve`));
}

/** 휴가 반려 @param {number} id @param {string} rejectReason 필수, 200자 이하 */
export function rejectLeave(id, rejectReason) {
  return callApi(client.patch(`/admin/leaves/${id}/reject`, { rejectReason }));
}

/** 비품 승인 @param {number} id */
export function approveSupply(id) {
  return callApi(client.patch(`/admin/supplies/${id}/approve`));
}

/** 비품 반려 @param {number} id @param {string} rejectReason 필수, 200자 이하 */
export function rejectSupply(id, rejectReason) {
  return callApi(client.patch(`/admin/supplies/${id}/reject`, { rejectReason }));
}
