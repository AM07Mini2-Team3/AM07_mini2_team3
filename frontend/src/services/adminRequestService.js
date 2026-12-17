import client, { callApi } from './client.js';

/*
 * 관리자 승인용 신청 목록 (관리자만, 아니면 403)
 * 상태를 빼면 백엔드 기본값 PENDING(승인 대기)
 */

/** @param {{ status?: string, page?: number, size?: number }} [query] */
export function getAdminLeaveRequests({ status = 'PENDING', page = 0, size = 10 } = {}) {
  return callApi(client.get('/admin/leaves', { params: { status, page, size } }));
}

/** @param {{ status?: string, page?: number, size?: number }} [query] */
export function getAdminSupplyRequests({ status = 'PENDING', page = 0, size = 10 } = {}) {
  return callApi(client.get('/admin/supplies', { params: { status, page, size } }));
}
