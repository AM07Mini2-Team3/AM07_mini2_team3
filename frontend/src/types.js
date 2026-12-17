/**
 * 여러 파일에서 함께 쓰는 데이터 모양 (JSDoc 타입 정의)
 * 실행되는 코드는 없고, VS Code 자동완성과 주석 설명에만 쓰입니다.
 * 사용: @param {import('../types.js').Employee} employee
 * 필드 기준: docs/4.API_설계서.md
 */

/**
 * 로그인한 직원
 * @typedef {object} Employee
 * @property {number} id
 * @property {string} email
 * @property {string} name
 * @property {'EMPLOYEE' | 'ADMIN'} role
 * @property {string} departmentName
 */

/**
 * 로그인·토큰 재발급(POST /auth/refresh) 성공 응답 data
 * @typedef {object} LoginResult
 * @property {string} accessToken
 * @property {string} refreshToken 재발급용 (43자, 최초 발급 7일 뒤 만료, 재발급 때마다 새 값으로 교체)
 * @property {string} tokenType
 * @property {number} expiresIn Access Token 유효 시간(초)
 * @property {Employee} employee
 */

/**
 * services의 모든 함수가 돌려주는 결과 (services/client.js의 callApi)
 * @typedef {{ ok: true, data: any, message: string }} ApiSuccess
 * @typedef {{ ok: false, status: number, code: string, message: string, fieldErrors: Record<string, string> }} ApiFailure
 * @typedef {ApiSuccess | ApiFailure} ApiResult
 */

export {};
