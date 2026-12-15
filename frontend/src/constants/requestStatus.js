/**
 * 휴가·비품 신청 상태. Backend enum 값과 같아야 합니다.
 * 코드에서 'PENDING' 같은 문자열을 직접 쓰지 말고 이 상수를 사용합니다.
 */
export const REQUEST_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELED: 'CANCELED',
});

/** @typedef {typeof REQUEST_STATUS[keyof typeof REQUEST_STATUS]} RequestStatus */

/** 화면에 보여 줄 한글 이름 */
export const REQUEST_STATUS_LABEL = Object.freeze({
  [REQUEST_STATUS.PENDING]: '승인 대기',
  [REQUEST_STATUS.APPROVED]: '승인',
  [REQUEST_STATUS.REJECTED]: '반려',
  [REQUEST_STATUS.CANCELED]: '취소',
});
