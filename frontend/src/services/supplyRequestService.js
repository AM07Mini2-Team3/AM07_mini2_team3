import client, { callApi } from './client.js';

/**
 * 비품 신청 화면 API (docs/4.API_설계서.md 5.4)
 * 모든 함수는 ApiResult({ ok, data } / { ok: false, code, message, fieldErrors })를 돌려주고 예외를 던지지 않습니다.
 *
 * 홈 화면의 getMySupplies(supplyService.js, api.js 기반)는 수아 님이 응답 처리 방식을 정리하는 중이라 건드리지 않았습니다.
 * 정리가 끝나면 두 파일을 하나로 합칩니다.
 */

/**
 * 비품 신청
 * @param {{ itemName: string, quantity: number, reason?: string }} body 수량은 1~10 정수
 */
export function requestSupply(body) {
  return callApi(client.post('/supplies', body));
}

/**
 * 내 비품 신청 목록 (PageResponse: content, totalElements, totalPages, number, size)
 * @param {{ status?: string | null, page?: number, size?: number }} [query] status가 없으면 전체
 */
export function getMySupplyRequests({ status, page = 0, size = 10 } = {}) {
  return callApi(client.get('/supplies/me', { params: { page, size, ...(status && { status }) } }));
}

/** 대기 중인 비품 신청 취소 (PENDING만 가능, 그 외 409 INVALID_STATUS) @param {number} id */
export function cancelSupplyRequest(id) {
  return callApi(client.patch(`/supplies/${id}/cancel`));
}
