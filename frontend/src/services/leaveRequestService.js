import { REQUEST_STATUS } from '../constants/requestStatus.js';
import client, { callApi } from './client.js';
import { readAllPagesByStatuses } from './readAllPages.js';

/**
 * 휴가 신청 화면 API (docs/4.API_설계서.md 5.2~5.3)
 * 모든 함수는 ApiResult({ ok, data } / { ok: false, code, message, fieldErrors })를 돌려주고 예외를 던지지 않습니다.
 *
 * 홈 화면의 getMyLeaves(leaveService.js, api.js 기반)는 수아 님이 응답 처리 방식을 정리하는 중이라 건드리지 않았습니다.
 * 정리가 끝나면 두 파일을 하나로 합칩니다.
 */

/**
 * 휴가 신청
 * @param {{ type: 'ANNUAL' | 'HALF' | 'SICK', startDate: string, endDate: string, reason?: string }} body 날짜는 'YYYY-MM-DD'
 */
export function requestLeave(body) {
  return callApi(client.post('/leaves', body));
}

/**
 * 내 휴가 신청 목록 (PageResponse: content, totalElements, totalPages, number, size)
 * @param {{ status?: string | null, page?: number, size?: number }} [query] status가 없으면 전체
 */
export function getMyLeaveRequests({ status, page = 0, size = 10 } = {}) {
  return callApi(client.get('/leaves/me', { params: { page, size, ...(status && { status }) } }));
}

/**
 * 캘린더용: 내 승인 대기 + 승인 휴가 전체 (대기 → 승인 순서, 겹치면 승인 쪽)
 * 반려·취소된 신청은 실제로 쉬지 않으므로 캘린더에 그리지 않습니다.
 */
export function getMyCalendarLeaves() {
  return readAllPagesByStatuses(getMyLeaveRequests, [REQUEST_STATUS.PENDING, REQUEST_STATUS.APPROVED]);
}

/**
 * 잔여 휴가 (GET /employees/me 중 totalLeave, usedLeave, remainingLeave를 사용)
 * 신청 폼에서 남은 일수 안내와 제출 전 확인에 씁니다.
 */
export function getLeaveBalance() {
  return callApi(client.get('/employees/me'));
}

/** 휴가 신청 상세 @param {number} id */
export function getLeaveRequest(id) {
  return callApi(client.get(`/leaves/${id}`));
}

/** 대기 중인 휴가 신청 취소 (PENDING만 가능, 그 외 409 INVALID_STATUS) @param {number} id */
export function cancelLeaveRequest(id) {
  return callApi(client.patch(`/leaves/${id}/cancel`));
}
