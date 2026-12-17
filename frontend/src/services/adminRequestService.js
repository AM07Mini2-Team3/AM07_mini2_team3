import client, { callApi } from './client.js';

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

const PAGE_SIZE_MAX = 50; // 백엔드 목록 size 최대값
const PAGE_LIMIT = 20; // 전체 조회 안전장치 (최대 1000건)
const READ_ATTEMPTS = 3;

/** 한 상태의 신청을 페이지 끝까지 한 번 읽음. 읽는 동안 전체 건수가 바뀌었으면 changed */
async function readPages(getPage, status) {
  const byId = new Map(); // 앞 페이지 항목이 밀려 다음 페이지에 또 나오면 하나만 남김
  let firstTotal = null;
  let changed = false;
  for (let page = 0; page < PAGE_LIMIT; page += 1) {
    const result = await getPage({ status, page, size: PAGE_SIZE_MAX });
    if (!result.ok) return result;
    const total = result.data?.totalElements ?? 0;
    if (firstTotal == null) firstTotal = total;
    else if (total !== firstTotal) changed = true;
    for (const item of result.data?.content ?? []) byId.set(item.id, item);
    if (page + 1 >= (result.data?.totalPages ?? 0)) break;
  }
  return { ok: true, data: [...byId.values()], changed };
}

/**
 * 한 상태의 신청을 페이지 끝까지 받아 배열로 합칩니다.
 * 관리자 목록 API는 신청일 최신순 고정이라, 다른 순서로 보거나 캘린더에 그릴 때 전체를 받아 화면에서 정렬합니다.
 * 페이지를 넘기는 사이 다른 관리자가 처리하면 목록이 당겨져 한 건을 건너뛸 수 있어, 전체 건수가 바뀌면 처음부터 다시 읽습니다.
 * (완전히 막으려면 서버가 한 번에 주거나 커서 방식이어야 함. 여러 번 바뀌면 마지막으로 읽은 목록을 씀)
 * @returns {Promise<import('../types.js').ApiResult>} 성공 data는 신청 배열
 */
async function getAll(getPage, status) {
  let result;
  for (let attempt = 0; attempt < READ_ATTEMPTS; attempt += 1) {
    result = await readPages(getPage, status);
    if (!result.ok || !result.changed) break;
  }
  return result.ok ? { ok: true, data: result.data } : result;
}

/** 한 상태의 휴가 신청 전체 @param {string} status */
export function getAllAdminLeaveRequests(status) {
  return getAll(getAdminLeaveRequests, status);
}

/** 한 상태의 비품 신청 전체 @param {string} status */
export function getAllAdminSupplyRequests(status) {
  return getAll(getAdminSupplyRequests, status);
}

/**
 * 캘린더용: 승인 대기 + 승인 휴가 전체
 * 대기 → 승인 순서로 차례로 받습니다. 그 사이 승인된 신청은 뒤에 받는 승인 목록에 들어 있어 빠지지 않고,
 * 두 목록에 모두 나오면 id로 하나만 남깁니다(나중에 받은 승인 쪽). 동시에 받으면 그 사이 승인된 신청이 양쪽에서 빠질 수 있습니다.
 * @returns {Promise<import('../types.js').ApiResult>} 성공 data는 휴가 배열
 */
export async function getAdminCalendarLeaves() {
  const pending = await getAllAdminLeaveRequests('PENDING');
  if (!pending.ok) return pending;
  const approved = await getAllAdminLeaveRequests('APPROVED');
  if (!approved.ok) return approved;
  const byId = new Map([...pending.data, ...approved.data].map((leave) => [leave.id, leave]));
  return { ok: true, data: [...byId.values()] };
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
