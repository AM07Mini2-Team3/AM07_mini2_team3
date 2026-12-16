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
 */
export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      expiresAt: null, // Access Token 만료 시각(ms)
      refreshToken: null,
      /** @type {import('../types.js').Employee | null} */
      employee: null,

      /** 로그인·토큰 재발급 응답을 저장 (두 응답 모양이 같음) @param {import('../types.js').LoginResult} result */
      login: ({ accessToken, refreshToken, expiresIn, employee }) =>
        set({ token: accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000, employee }),

      /** 로컬 로그인 상태만 지웁니다. 서버 로그아웃까지 하려면 services/authService.js의 logout() */
      logout: () => set({ token: null, expiresAt: null, refreshToken: null, employee: null }),
    }),
    {
      name: 'workhelper-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, expiresAt, refreshToken, employee }) => ({ token, expiresAt, refreshToken, employee }),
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

/* 관리자인지 */
export function isAdmin(state) {
  return isLoggedIn(state) && state.employee?.role === 'ADMIN';
}
