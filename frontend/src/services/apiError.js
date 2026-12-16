export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors ?? {};
  }
}

// callApi 실패(ApiError)는 서버 메시지를 그대로, 그 외는 기본 문구
export function getErrorMessage(err, fallback = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.') {
  return err?.name === 'ApiError' ? err.message : fallback;
}