/**
 * 개발용 가짜 API(MSW)의 메모리 데이터
 * 새로고침하면 처음 상태로 돌아갑니다. 실제 직원 정보가 아닌 시연용 값입니다.
 * 필드 이름과 값 형식은 백엔드 DTO(LoginResponse, MyInfoResponse, LeaveResponse, SupplyResponse)와 같게 맞춥니다.
 */

/** 오늘 기준 n일 뒤 날짜 'YYYY-MM-DD' (로컬 시간) */
export function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 오늘 기준 n일 뒤 'YYYY-MM-DDTHH:mm:ss' (백엔드 LocalDateTime 형식) */
export function isoDateTime(offsetDays = 0, time = '09:00:00') {
  return `${isoDate(offsetDays)}T${time}`;
}

/** 지금 시각 'YYYY-MM-DDTHH:mm:ss' (로컬 시간) */
export function nowDateTime() {
  return isoDateTime(0, new Date().toTimeString().slice(0, 8));
}

/** 로그인 가능한 테스트 계정. registered=false는 계정 등록 전 직원 */
const employees = [
  {
    id: 1, email: 'kim@workhelper.com', password: 'password1', registered: true,
    name: '김지원', role: 'EMPLOYEE', position: '사원', departmentName: '개발팀',
    totalLeave: 15, usedLeave: 3,
  },
  {
    id: 2, email: 'admin@workhelper.com', password: 'admin1234', registered: true,
    name: '이관리', role: 'ADMIN', position: '팀장', departmentName: '인사팀',
    totalLeave: 20, usedLeave: 5,
  },
  {
    id: 3, email: 'park@workhelper.com', password: null, registered: false,
    name: '박하늘', role: 'EMPLOYEE', position: '사원', departmentName: '영업팀',
    totalLeave: 15, usedLeave: 0,
  },
];

const leaves = [
  { id: 1, employeeId: 1, type: 'ANNUAL', startDate: isoDate(12), endDate: isoDate(14), days: 3, reason: '가족 여행', status: 'PENDING', rejectReason: null, createdAt: isoDateTime(-1, '10:12:00') },
  { id: 2, employeeId: 1, type: 'HALF', startDate: isoDate(5), endDate: isoDate(5), days: 0.5, reason: '병원 진료', status: 'PENDING', rejectReason: null, createdAt: isoDateTime(-2, '14:30:00') },
  { id: 3, employeeId: 1, type: 'ANNUAL', startDate: isoDate(-20), endDate: isoDate(-19), days: 2, reason: '개인 사유', status: 'APPROVED', rejectReason: null, createdAt: isoDateTime(-30) },
  { id: 4, employeeId: 1, type: 'ANNUAL', startDate: isoDate(-10), endDate: isoDate(-10), days: 1, reason: '이사', status: 'REJECTED', rejectReason: '프로젝트 마감 주간입니다. 다음 주로 조정해 주세요.', createdAt: isoDateTime(-15) },
  { id: 5, employeeId: 1, type: 'SICK', startDate: isoDate(-40), endDate: isoDate(-39), days: 0, reason: '감기', status: 'APPROVED', rejectReason: null, createdAt: isoDateTime(-40, '08:20:00') },
  { id: 6, employeeId: 1, type: 'HALF', startDate: isoDate(-50), endDate: isoDate(-50), days: 0.5, reason: '', status: 'CANCELED', rejectReason: null, createdAt: isoDateTime(-55) },
  { id: 7, employeeId: 2, type: 'ANNUAL', startDate: isoDate(20), endDate: isoDate(21), days: 2, reason: '연말 휴가', status: 'PENDING', rejectReason: null, createdAt: isoDateTime(-3) },
];

// 페이지 이동을 확인할 수 있도록 지난 신청을 더 채웁니다 (김지원, 승인 완료)
for (let i = 0; i < 8; i += 1) {
  leaves.push({
    id: 100 + i, employeeId: 1, type: i % 3 === 0 ? 'HALF' : 'ANNUAL',
    startDate: isoDate(-70 - i * 14), endDate: isoDate(-70 - i * 14), days: i % 3 === 0 ? 0.5 : 1,
    reason: '개인 사유', status: 'APPROVED', rejectReason: null, createdAt: isoDateTime(-75 - i * 14),
  });
}

const supplies = [
  { id: 1, employeeId: 1, itemName: '27인치 모니터', quantity: 1, reason: '듀얼 모니터 사용', status: 'PENDING', rejectReason: null, createdAt: isoDateTime(-1, '11:00:00') },
  { id: 2, employeeId: 1, itemName: '무선 키보드', quantity: 1, reason: '', status: 'APPROVED', rejectReason: null, createdAt: isoDateTime(-12) },
  { id: 3, employeeId: 1, itemName: '노트북 거치대', quantity: 2, reason: '팀 공용', status: 'REJECTED', rejectReason: '이번 분기 예산이 소진되었습니다.', createdAt: isoDateTime(-20) },
];

const notices = [
  { id: 1, title: '연말 휴무 안내', content: '12/31은 전사 휴무입니다.', pinned: true, createdAt: isoDateTime(-2) },
  { id: 2, title: '1분기 연차 촉진 안내', content: '남은 연차 사용 계획을 팀장님께 공유해 주세요.', pinned: false, createdAt: isoDateTime(-5) },
  { id: 3, title: '사무실 비품 신청 절차 변경', content: '비품 신청은 WorkHelper에서 접수합니다.', pinned: false, createdAt: isoDateTime(-9) },
  { id: 4, title: '보안 교육 이수 안내', content: '이번 달 말까지 온라인 보안 교육을 이수해 주세요.', pinned: false, createdAt: isoDateTime(-14) },
];

export const db = {
  employees,
  leaves,
  supplies,
  notices,
  nextId: 1000,
  /** 발급한 Access Token → 직원 id (서버 저장소 흉내. 만료 테스트는 sessionStorage의 token 값을 바꿔서 함) */
  accessTokens: new Map(),
  /** 발급한 Refresh Token → 직원 id (재발급 때 교체, 로그아웃 때 삭제) */
  refreshTokens: new Map(),
};

/*
 * 발급한 토큰 목록은 sessionStorage에 따로 저장합니다.
 * 신청 데이터와 달리 토큰까지 새로고침 때 사라지면, 새로고침할 때마다 로그아웃되어 개발이 불편하기 때문입니다.
 */
const TOKEN_STORAGE_KEY = 'workhelper-mock-tokens';

try {
  const saved = JSON.parse(sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? 'null');
  if (saved) {
    db.accessTokens = new Map(saved.accessTokens);
    db.refreshTokens = new Map(saved.refreshTokens);
  }
} catch {
  // 저장값이 깨졌으면 빈 목록으로 시작 (다시 로그인)
}

/** 토큰 목록을 바꾼 뒤 호출 */
export function saveTokens() {
  sessionStorage.setItem(
    TOKEN_STORAGE_KEY,
    JSON.stringify({ accessTokens: [...db.accessTokens], refreshTokens: [...db.refreshTokens] }),
  );
}

/** 잔여 휴가 = 총 휴가 - 사용 (백엔드 Employee.getRemainingLeave와 같은 계산) */
export function remainingLeave(employee) {
  return employee.totalLeave - employee.usedLeave;
}
