import { delay, http, HttpResponse } from 'msw';
import { db, isoDate, nowDateTime, remainingLeave, saveTokens } from './db.js';

/**
 * 개발용 가짜 API 요청 처리
 * 주소·요청·응답·오류 형식은 docs/4.API_설계서.md와 백엔드 브랜치(feature/backend-auth, feat/backend-work-apis)를 따릅니다.
 * 백엔드 규칙이 바뀌면 이 파일과 db.js만 맞추면 되고, 화면·service 코드는 그대로 둡니다.
 * 주소 앞부분('*')은 VITE_API_URL의 호스트와 관계없이 '/api/...' 경로를 가로챕니다.
 */
const API = '*/api';
const LATENCY_MS = 300; // 로딩 표시를 확인할 수 있을 만큼만 지연

const SIGNUP_CODE = '123456'; // 가짜 메일로 받았다고 가정하는 인증 코드
const SIGNUP_CODE_MESSAGE = '입력한 정보가 인사 정보와 일치하면 인증 코드를 보냈습니다.';
const SIGNUP_FAILED_MESSAGE = '인증 코드가 올바르지 않거나 만료되었습니다. 코드를 다시 받아 주세요.';

// ---------- 응답 모양 (ApiResponse) ----------

const ok = (data, message = '') => HttpResponse.json({ success: true, data, message });

const ERRORS = {
  INVALID_INPUT: [400, '입력값이 올바르지 않습니다.'],
  INVALID_DATE_RANGE: [400, '휴가 기간이 올바르지 않습니다.'],
  INSUFFICIENT_LEAVE: [400, '잔여 휴가 일수가 부족합니다.'],
  LOGIN_FAILED: [401, '이메일 또는 비밀번호가 올바르지 않습니다.'],
  UNAUTHORIZED: [401, '인증이 필요합니다.'],
  FORBIDDEN: [403, '요청에 접근할 권한이 없습니다.'],
  NOT_FOUND: [404, '요청한 정보를 찾을 수 없습니다.'],
  INVALID_STATUS: [409, '이미 처리되었거나 변경할 수 없는 신청입니다.'],
};

function fail(code, { message, fields } = {}) {
  const [status, defaultMessage] = ERRORS[code];
  const error = { code, message: message ?? defaultMessage, ...(fields && { fields }) };
  return HttpResponse.json({ success: false, error }, { status });
}

/** 필드 오류가 있으면 400 INVALID_INPUT, 없으면 null */
function invalidFields(fields) {
  return Object.keys(fields).length ? fail('INVALID_INPUT', { fields }) : null;
}

// ---------- 인증 ----------

/** 43자 URL-safe 무작위 문자열 (백엔드 Refresh Token 형식과 같게) */
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** 로그인·재발급 응답 (LoginResponse). Access·Refresh Token을 새로 발급해 저장 */
function issueTokens(employee) {
  const accessToken = `mock-access-${randomToken()}`;
  const refreshToken = randomToken();
  db.accessTokens.set(accessToken, employee.id);
  db.refreshTokens.set(refreshToken, employee.id);
  saveTokens();
  const { id, email, name, role, departmentName } = employee;
  return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: 3600, employee: { id, email, name, role, departmentName } };
}

/** Authorization 헤더의 토큰으로 로그인 직원 찾기 */
function currentEmployee(request) {
  const token = request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  const id = token && db.accessTokens.get(token);
  return id ? db.employees.find((e) => e.id === id && e.registered) : undefined;
}

/** 재발급·로그아웃 요청의 refreshToken 확인: 형식 오류 400, 없는 토큰 401 */
async function refreshTokenOf(request) {
  const { refreshToken } = await request.json().catch(() => ({}));
  if (!/^[A-Za-z0-9_-]{43}$/.test(refreshToken ?? '')) return { error: fail('INVALID_INPUT') };
  if (!db.refreshTokens.has(refreshToken)) return { error: fail('UNAUTHORIZED') };
  return { refreshToken };
}

/** 로그인이 필요한 처리를 감쌉니다. 토큰이 없거나 틀리면 401 UNAUTHORIZED */
const authed = (handler) => async (info) => {
  await delay(LATENCY_MS);
  const me = currentEmployee(info.request);
  if (!me) return fail('UNAUTHORIZED');
  return handler({ ...info, me });
};

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailNameErrors({ email, name }) {
  const fields = {};
  if (!email?.trim()) fields.email = '이메일을 입력해 주세요.';
  else if (!EMAIL_PATTERN.test(email.trim())) fields.email = '올바른 이메일 형식이 아닙니다.';
  if (!name?.trim()) fields.name = '이름을 입력해 주세요.';
  return fields;
}

const authHandlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(LATENCY_MS);
    const body = await request.json();
    const fields = {};
    if (!body.email?.trim()) fields.email = '이메일을 입력해 주세요.';
    if (!body.password) fields.password = '비밀번호를 입력해 주세요.';
    const invalid = invalidFields(fields);
    if (invalid) return invalid;

    const employee = db.employees.find((e) => e.email === normalizeEmail(body.email));
    if (!employee?.registered || employee.password !== body.password) return fail('LOGIN_FAILED');
    return ok(issueTokens(employee));
  }),

  // 재발급: 이전 Refresh Token은 폐기하고 두 토큰을 새로 발급 (Access Token 불필요)
  http.post(`${API}/auth/refresh`, async ({ request }) => {
    await delay(LATENCY_MS);
    const { refreshToken, error } = await refreshTokenOf(request);
    if (error) return error;
    const employeeId = db.refreshTokens.get(refreshToken);
    db.refreshTokens.delete(refreshToken);
    return ok(issueTokens(db.employees.find((e) => e.id === employeeId)));
  }),

  // 로그아웃: 제출한 Refresh Token만 삭제 (기존 Access Token은 만료 전까지 유효 — 백엔드와 같음)
  http.post(`${API}/auth/logout`, async ({ request }) => {
    await delay(LATENCY_MS);
    const { refreshToken, error } = await refreshTokenOf(request);
    if (error) return error;
    db.refreshTokens.delete(refreshToken);
    saveTokens();
    return HttpResponse.json({ success: true, message: '로그아웃되었습니다.' });
  }),

  // 정보가 맞지 않아도 같은 200 응답 (직원 존재 여부를 숨기는 설계와 같게)
  http.post(`${API}/auth/signup/verification-code`, async ({ request }) => {
    await delay(LATENCY_MS);
    const body = await request.json();
    const invalid = invalidFields(emailNameErrors(body));
    if (invalid) return invalid;
    return ok({ expiresIn: 600, resendAfter: 60 }, SIGNUP_CODE_MESSAGE);
  }),

  http.post(`${API}/auth/signup`, async ({ request }) => {
    await delay(LATENCY_MS);
    const body = await request.json();
    const fields = emailNameErrors(body);
    if (!/^\d{6}$/.test(body.verificationCode ?? '')) fields.verificationCode = '인증 코드는 숫자 6자리여야 합니다.';
    if (!body.password || body.password.length < 8 || body.password.length > 20) fields.password = '비밀번호는 8~20자여야 합니다.';
    else if (!/[a-zA-Z]/.test(body.password) || !/\d/.test(body.password)) fields.password = '비밀번호에는 영문과 숫자가 포함되어야 합니다.';
    if (body.password !== body.passwordConfirm) fields.passwordConfirm = '비밀번호가 일치하지 않습니다.';
    const invalid = invalidFields(fields);
    if (invalid) return invalid;

    const employee = db.employees.find((e) => e.email === normalizeEmail(body.email) && e.name === body.name.trim());
    if (!employee || employee.registered || body.verificationCode !== SIGNUP_CODE) {
      return fail('INVALID_INPUT', { message: SIGNUP_FAILED_MESSAGE });
    }
    employee.registered = true;
    employee.password = body.password;
    return ok({ id: employee.id, email: employee.email, name: employee.name });
  }),
];

// ---------- 공통: 목록 페이징 (PageResponse) ----------

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELED'];

/** status·page·size 쿼리 검증 후 { status, page, size } 또는 오류 응답 */
function listQuery(request) {
  const params = new URL(request.url).searchParams;
  const status = params.get('status') || null;
  const page = Number(params.get('page') ?? 0);
  const size = Number(params.get('size') ?? 10);
  if ((status && !STATUSES.includes(status)) || !Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > 50) {
    return { error: fail('INVALID_INPUT') };
  }
  return { status, page, size };
}

function toPage(items, page, size) {
  const sorted = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    content: sorted.slice(page * size, page * size + size),
    totalElements: sorted.length,
    totalPages: Math.ceil(sorted.length / size),
    number: page,
    size,
  };
}

/** 본인 신청 찾기: 없으면 404, 남의 것이면 403 */
function findOwn(list, id, me) {
  const item = list.find((x) => x.id === Number(id));
  if (!item) return { error: fail('NOT_FOUND') };
  if (item.employeeId !== me.id) return { error: fail('FORBIDDEN') };
  return { item };
}

function cancelPending(item) {
  if (item.status !== 'PENDING') return fail('INVALID_STATUS');
  item.status = 'CANCELED';
  item.rejectReason = null;
  return null;
}

// ---------- 내 정보 ----------

const employeeHandlers = [
  http.get(`${API}/employees/me`, authed(({ me }) => {
    const { id, email, name, position, departmentName, totalLeave, usedLeave } = me;
    return ok({ id, email, name, position, departmentName, totalLeave, usedLeave, remainingLeave: remainingLeave(me) });
  })),
];

// ---------- 휴가 ----------

const LEAVE_TYPES = ['ANNUAL', 'HALF', 'SICK'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 시작일~종료일의 평일 수 (백엔드 LeaveService.countWeekdays와 같은 결과) */
function countWeekdays(startDate, endDate) {
  let count = 0;
  for (let d = new Date(`${startDate}T00:00:00`); d <= new Date(`${endDate}T00:00:00`); d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) count += 1;
  }
  return count;
}

/**
 * 본인 신청 응답: 백엔드(@JsonInclude NON_NULL)처럼 null 필드는 빼고, 신청자 이름(employeeName)은 관리자 목록에만 넣습니다.
 * employeeId는 가짜 저장소 내부 값이라 응답에 넣지 않습니다.
 */
function ownResponse(item) {
  return Object.fromEntries(Object.entries(item).filter(([key, value]) => key !== 'employeeId' && value != null));
}

const leaveResponse = ownResponse;

const leaveHandlers = [
  http.post(`${API}/leaves`, authed(async ({ request, me }) => {
    const body = await request.json();
    const fields = {};
    if (!LEAVE_TYPES.includes(body.type)) fields.type = '휴가 유형을 선택해 주세요.';
    if (!DATE_PATTERN.test(body.startDate ?? '')) fields.startDate = '시작일을 입력해 주세요.';
    if (!DATE_PATTERN.test(body.endDate ?? '')) fields.endDate = '종료일을 입력해 주세요.';
    if ((body.reason ?? '').length > 200) fields.reason = '사유는 200자 이하여야 합니다.';
    const invalid = invalidFields(fields);
    if (invalid) return invalid;

    const { type, startDate, endDate } = body;
    if (endDate < startDate || startDate < isoDate(0) || (type === 'HALF' && startDate !== endDate)
      || (type === 'ANNUAL' && countWeekdays(startDate, endDate) === 0)) {
      return fail('INVALID_DATE_RANGE');
    }
    const days = { HALF: 0.5, SICK: 0, ANNUAL: countWeekdays(startDate, endDate) }[type];
    if (days > remainingLeave(me)) return fail('INSUFFICIENT_LEAVE');

    const leave = {
      id: (db.nextId += 1), employeeId: me.id, type, startDate, endDate, days,
      reason: body.reason ?? null, status: 'PENDING', rejectReason: null,
      createdAt: nowDateTime(),
    };
    db.leaves.push(leave);
    return ok(leaveResponse(leave));
  })),

  http.get(`${API}/leaves/me`, authed(({ request, me }) => {
    const query = listQuery(request);
    if (query.error) return query.error;
    const mine = db.leaves.filter((l) => l.employeeId === me.id && (!query.status || l.status === query.status));
    const page = toPage(mine, query.page, query.size);
    return ok({ ...page, content: page.content.map(leaveResponse) });
  })),

  http.get(`${API}/leaves/:id`, authed(({ params, me }) => {
    const leave = db.leaves.find((l) => l.id === Number(params.id));
    if (!leave) return fail('NOT_FOUND');
    if (leave.employeeId !== me.id && me.role !== 'ADMIN') return fail('FORBIDDEN');
    return ok(leaveResponse(leave));
  })),

  http.patch(`${API}/leaves/:id/cancel`, authed(({ params, me }) => {
    const { item, error } = findOwn(db.leaves, params.id, me);
    if (error) return error;
    return cancelPending(item) ?? ok(leaveResponse(item));
  })),
];

// ---------- 비품 ----------

const supplyResponse = ownResponse;

const supplyHandlers = [
  http.post(`${API}/supplies`, authed(async ({ request, me }) => {
    const body = await request.json();
    const fields = {};
    if (!body.itemName?.trim()) fields.itemName = '품목명을 입력해 주세요.';
    else if (body.itemName.length > 50) fields.itemName = '품목명은 50자 이하여야 합니다.';
    if (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 10) fields.quantity = '수량은 1~10 사이여야 합니다.';
    if ((body.reason ?? '').length > 200) fields.reason = '사유는 200자 이하여야 합니다.';
    const invalid = invalidFields(fields);
    if (invalid) return invalid;

    const supply = {
      id: (db.nextId += 1), employeeId: me.id, itemName: body.itemName.trim(), quantity: body.quantity,
      reason: body.reason ?? null, status: 'PENDING', rejectReason: null,
      createdAt: nowDateTime(),
    };
    db.supplies.push(supply);
    return ok(supplyResponse(supply));
  })),

  http.get(`${API}/supplies/me`, authed(({ request, me }) => {
    const query = listQuery(request);
    if (query.error) return query.error;
    const mine = db.supplies.filter((s) => s.employeeId === me.id && (!query.status || s.status === query.status));
    const page = toPage(mine, query.page, query.size);
    return ok({ ...page, content: page.content.map(supplyResponse) });
  })),

  http.patch(`${API}/supplies/:id/cancel`, authed(({ params, me }) => {
    const { item, error } = findOwn(db.supplies, params.id, me);
    if (error) return error;
    return cancelPending(item) ?? ok(supplyResponse(item));
  })),
];

// ---------- 공지 (백엔드 미구현: API 설계서 5.5 기준) ----------

const noticeHandlers = [
  http.get(`${API}/notices`, authed(({ request }) => {
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 10);
    const sorted = [...db.notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
    return ok({
      content: sorted.slice(page * size, page * size + size),
      totalElements: sorted.length,
      totalPages: Math.ceil(sorted.length / size),
      number: page,
      size,
    });
  })),

  http.get(`${API}/notices/:id`, authed(({ params }) => {
    const notice = db.notices.find((n) => n.id === Number(params.id));
    return notice ? ok(notice) : fail('NOT_FOUND');
  })),
];

export const handlers = [
  ...authHandlers,
  ...employeeHandlers,
  ...leaveHandlers,
  ...supplyHandlers,
  ...noticeHandlers,
];
