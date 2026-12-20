import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/*
 * 로그인 상태. sessionStorage에 저장해 새로고침해도 유지하고, 탭을 닫으면 지워집니다.
 * 컴포넌트: useAuthStore((s) => s.employee) / 컴포넌트 밖: useAuthStore.getState().token
 * 데이터 모양은 types.js (Employee, LoginResult)
 *
 * Refresh Token도 같은 sessionStorage에 둡니다. (docs/6.Frontend_개발_명세서.md 7.3)
 * - 백엔드가 쿠키 없이 JSON으로만 주고받는 구조라 httpOnly 쿠키는 쓸 수 없습니다.
 * - 메모리에만 두면 새로고침마다 다시 로그인해야 해서, 탭 단위로 지워지는 sessionStorage를 씁니다.
 * - 재발급 때마다 서버가 값을 교체하고 이전 값은 거부하며, 최초 발급 7일 뒤에는 만료됩니다.
 *
 * sessionId: 로그인할 때마다 새로 만들고, 토큰 재발급에서는 유지합니다.
 * 로그아웃·재로그인 전에 보낸 요청이나 재발급 응답이 늦게 도착해도 지금 세션에 섞이지 않게 비교하는 값입니다. (services/client.js)
 */
/* 예측할 수 없는 값으로 만듭니다 (crypto.getRandomValues는 https가 아닌 주소에서도 동작) */
const newSessionId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const tokens = ({ accessToken, refreshToken, expiresIn, employee, tokenType }) => ({
  token: accessToken,
  refreshToken,
  expiresAt: Date.now() + expiresIn * 1000,
  employee: tokenType === 'Demo' ? { ...employee, adminDemo: true } : employee,
});

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      expiresAt: null, // Access Token 만료 시각(ms)
      refreshToken: null,
      sessionId: null,
      /** @type {import('../types.js').Employee | null} */
      employee: null,

      /** 로그인 응답 저장 (새 세션 시작) @param {import('../types.js').LoginResult} result */
      login: (result) => set({ ...tokens(result), sessionId: newSessionId() }),

      /** 토큰 재발급 응답 저장 (같은 세션 유지, 응답 모양은 로그인과 같음) @param {import('../types.js').LoginResult} result */
      refreshed: (result) => set(tokens(result)),

      /** 로컬 로그인 상태만 지웁니다. 서버 로그아웃까지 하려면 services/authService.js의 logout() */
      logout: () => set({ token: null, expiresAt: null, refreshToken: null, sessionId: null, employee: null }),
    }),
    {
      name: 'workhelper-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, expiresAt, refreshToken, sessionId, employee }) => ({ token, expiresAt, refreshToken, sessionId, employee }),
    },
  ),
);

/*
 * 로그인 상태인지: Access Token이 유효하거나, 만료됐어도 Refresh Token으로 재발급할 수 있으면 로그인으로 봅니다.
 * 재발급이 실패하면 services/client.js가 logout()을 호출하고, 그때 ProtectedRoute가 로그인 화면으로 보냅니다.
 */
export function isLoggedIn(state) {
  if (!state.token) return false;
  const accessValid = typeof state.expiresAt === 'number' && state.expiresAt > Date.now();
  return accessValid || Boolean(state.refreshToken);
}

/* 로그인 상태이지만 Access Token이 만료돼 재발급이 필요한지 (ProtectedRoute가 화면을 보여 주기 전에 확인) */
export function needsRefresh(state) {
  return isLoggedIn(state) && !(typeof state.expiresAt === 'number' && state.expiresAt > Date.now());
}

/* 관리자인지 */
export function isAdmin(state) {
  return isLoggedIn(state) && state.employee?.role === 'ADMIN';
}
