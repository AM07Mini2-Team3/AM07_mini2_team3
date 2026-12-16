import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      employee: null, // { id, name, role, departmentName }
      isAuthenticated: false,
      login: (token, employee) => set({ token, employee, isAuthenticated: true }),
      logout: () => set({ token: null, employee: null, isAuthenticated: false }),
    }),
    { name: 'workhelper-auth', storage: createJSONStorage(() => sessionStorage) }
  )
);