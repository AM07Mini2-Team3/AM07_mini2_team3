import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/*
 * 로그인 상태. sessionStorage에 저장해 새로고침해도 유지하고, 탭을 닫으면 지워집니다.
 * 컴포넌트: useAuthStore((s) => s.employee) / 컴포넌트 밖: useAuthStore.getState().token
 * 데이터 모양은 types.js (Employee, LoginResult)
 */
export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      expiresAt: null, // 토큰 만료 시각(ms)
      /** @type {import('../types.js').Employee | null} */
      employee: null,

      /** @param {import('../types.js').LoginResult} result */
      login: ({ accessToken, expiresIn, employee }) =>
        set({ token: accessToken, expiresAt: Date.now() + expiresIn * 1000, employee }),

      logout: () => set({ token: null, expiresAt: null, employee: null }),
    }),
    {
      name: 'workhelper-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, expiresAt, employee }) => ({ token, expiresAt, employee }),
    },
  ),
);

/* 토큰이 있고 만료되지 않았는지 */
export function isLoggedIn(state) {
  return Boolean(state.token) && typeof state.expiresAt === 'number' && state.expiresAt > Date.now();
}

/* 관리자인지 */
export function isAdmin(state) {
  return isLoggedIn(state) && state.employee?.role === 'ADMIN';
}
