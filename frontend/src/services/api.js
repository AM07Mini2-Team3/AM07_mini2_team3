import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(err, fallback = '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.') {
  const data = err?.response?.data;
  return data?.error?.message ?? data?.message ?? (err?.code === 'ECONNABORTED' ? '응답이 너무 오래 걸려요. 다시 시도해 주세요.' : fallback);
}

// Spring Page({content: [...]}) 와 배열 응답을 모두 배열로 맞춤
export const toList = (data) => (Array.isArray(data) ? data : data?.content ?? []);

// 응답 외피 { success, data, message } 가 있으면 data만, 없으면 본문 그대로 돌려줍니다.
export const unwrap = (res) => {
  const body = res?.data;
  const wrapped = body && typeof body === 'object' && !Array.isArray(body) && 'data' in body && !('content' in body);
  return wrapped ? body.data : body;
};

// 목록 응답 → { items, totalPages }
// 배열 / Page({content, totalPages}) / Page DTO({content, page:{totalPages}}) 모두 지원
export const toPage = (data) => {
  if (Array.isArray(data)) return { items: data, totalPages: 1 };
  return {
    items: data?.content ?? data?.items ?? [],
    totalPages: data?.totalPages ?? data?.page?.totalPages ?? 1,
  };
};

export default api;