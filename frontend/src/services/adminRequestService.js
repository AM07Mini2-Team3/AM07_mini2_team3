import { REQUEST_STATUS } from '../constants/requestStatus.js';
import client, { callApi } from './client.js';
import { readAllPages, readAllPagesByStatuses } from './readAllPages.js';

/*
 * 관리자 승인 API (관리자만, 아니면 403)
 * 목록은 상태 하나씩 조회하며, 상태를 빼면 백엔드 기본값 PENDING(승인 대기)
 * 승인·반려는 PENDING만 가능하고, 이미 처리된 신청이면 409(INVALID_STATUS)
 */

/** @param {{ status?: string, page?: number, size?: number, sort?: string }} [query] */
export function getAdminLeaveRequests({ status = 'PENDING', page = 0, size = 10, sort = 'createdAt,desc' } = {}) {
  return callApi(client.get('/admin/leaves', { params: { status, page, size, sort } }));
}

/** @param {{ status?: string, page?: number, size?: number, sort?: string }} [query] */
export function getAdminSupplyRequests({ status = 'PENDING', page = 0, size = 10, sort = 'createdAt,desc' } = {}) {
  return callApi(client.get('/admin/supplies', { params: { status, page, size, sort } }));
}

/*
 * 승인 화면은 전체를 받아 화면에서 정렬합니다. '휴가일 가까운순'(진행 중 → 다가올 순 → 지난 순)은 서버 sort 한 줄로 표현할 수 없고,
 * 캘린더와 같은 날 휴가 인원 계산에도 전체가 필요하기 때문입니다. 서버 sort는 한 페이지씩 받는 화면에서 씁니다.
 */

/** 한 상태의 휴가 신청 전체 @param {string} status */
export function getAllAdminLeaveRequests(status) {
  return readAllPages(getAdminLeaveRequests, status);
}

/** 한 상태의 비품 신청 전체 @param {string} status */
export function getAllAdminSupplyRequests(status) {
  return readAllPages(getAdminSupplyRequests, status);
}

/** 캘린더용: 승인 대기 + 승인 휴가 전체 (대기 → 승인 순서, 겹치면 승인 쪽) */
export function getAdminCalendarLeaves() {
  return readAllPagesByStatuses(getAdminLeaveRequests, [REQUEST_STATUS.PENDING, REQUEST_STATUS.APPROVED]);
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
