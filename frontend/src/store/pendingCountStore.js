import { create } from 'zustand';
import { ROUTES } from '../constants/routes.js';
import { getAdminLeaveRequests, getAdminSupplyRequests } from '../services/adminRequestService.js';
import { getMyLeaveRequests } from '../services/leaveRequestService.js';
import { getMySupplyRequests } from '../services/supplyRequestService.js';
import { ROLE } from '../constants/role.js';
import { useAuthStore } from './authStore.js';

/*
 * 메뉴 옆에 보여 줄 승인 대기 건수 (메뉴 주소 → 건수)
 * - 휴가·비품: 내 신청 중 승인 대기
 * - 승인 관리(관리자): 승인할 휴가 + 비품 대기 (승인 관리 화면 탭용으로 휴가·비품 따로도 저장)
 * 목록 API를 1건만 요청하고 totalElements로 셉니다. 실패한 항목은 숫자를 비웁니다.
 * 저장하지 않으므로 새로고침하면 다시 받습니다.
 */
const usePendingCountStore = create(() => ({ employeeId: null, counts: {} }));

/** 승인 관리 화면의 휴가·비품 탭 숫자용 키 (메뉴 주소가 아닌 값) */
export const ADMIN_COUNT_KEY = Object.freeze({ LEAVES: 'admin:leaves', SUPPLIES: 'admin:supplies' });

const PENDING_ONE = { status: 'PENDING', page: 0, size: 1 };
const total = (response) => (response.ok ? response.data?.totalElements ?? 0 : null);

let latest = 0;

/** 지금 로그인한 직원 기준으로 다시 받기. 화면 이동·신청·취소 뒤에 부릅니다. */
export async function refreshPendingCounts() {
  const employee = useAuthStore.getState().employee;
  if (!employee) return;
  const requestId = ++latest;
  const isAdmin = employee.role === ROLE.ADMIN;

  const [myLeaves, mySupplies, adminLeaves, adminSupplies] = await Promise.all([
    getMyLeaveRequests(PENDING_ONE),
    getMySupplyRequests(PENDING_ONE),
    isAdmin ? getAdminLeaveRequests(PENDING_ONE) : null,
    isAdmin ? getAdminSupplyRequests(PENDING_ONE) : null,
  ]);
  if (requestId !== latest) return; // 더 늦게 시작한 요청이 있으면 그 결과를 씀

  const counts = { [ROUTES.LEAVES]: total(myLeaves), [ROUTES.SUPPLIES]: total(mySupplies) };
  if (isAdmin) {
    const leaves = total(adminLeaves);
    const supplies = total(adminSupplies);
    counts[ROUTES.ADMIN_APPROVALS] = leaves == null || supplies == null ? null : leaves + supplies;
    counts[ADMIN_COUNT_KEY.LEAVES] = leaves;
    counts[ADMIN_COUNT_KEY.SUPPLIES] = supplies;
  }
  usePendingCountStore.setState({ employeeId: employee.id, counts });
}

const NONE = {};

/** 메뉴 주소 → 대기 건수. 다른 계정으로 받아 둔 이전 값은 보여 주지 않음 */
export function usePendingCounts() {
  const employeeId = useAuthStore((s) => s.employee?.id);
  return usePendingCountStore((s) => (s.employeeId === employeeId ? s.counts : NONE));
}
