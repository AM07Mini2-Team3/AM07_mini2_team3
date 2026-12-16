/**
 * 비품 신청 입력 검증 (백엔드 SupplyRequestCreateRequest 규칙과 같게)
 * 서버도 같은 규칙으로 다시 검사하므로, 여기서는 제출 전에 빨리 알려 주는 용도입니다.
 */

export const SUPPLY_ITEM_MAX = 50;
export const SUPPLY_REASON_MAX = 200;
export const SUPPLY_QUANTITY_MIN = 1;
export const SUPPLY_QUANTITY_MAX = 10;

/**
 * @param {{ itemName: string, quantity: number, reason: string }} values
 * @returns {Record<string, string>} 칸 이름 → 오류 문구
 */
export function getSupplyFormErrors({ itemName, quantity, reason }) {
  const errors = {};
  const name = itemName.trim();
  if (!name) errors.itemName = '품목명을 입력해 주세요.';
  else if (name.length > SUPPLY_ITEM_MAX) errors.itemName = `품목명은 ${SUPPLY_ITEM_MAX}자 이하로 입력해 주세요.`;
  if (!Number.isInteger(quantity) || quantity < SUPPLY_QUANTITY_MIN || quantity > SUPPLY_QUANTITY_MAX) {
    errors.quantity = `수량은 ${SUPPLY_QUANTITY_MIN}~${SUPPLY_QUANTITY_MAX}개 사이로 입력해 주세요.`;
  }
  if (reason.length > SUPPLY_REASON_MAX) errors.reason = `사유는 ${SUPPLY_REASON_MAX}자 이하로 입력해 주세요.`;
  return errors;
}
