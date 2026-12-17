import client, { callApi } from './client.js';
import { ApiError } from './apiError.js';

// callApi는 예외를 던지지 않고 { ok, data, ... } 를 돌려줍니다.
// 화면(useAsync, ChatPage)의 오류 처리 흐름이 유지되도록 실패하면 ApiError를 던집니다.
async function run(request) {
  const result = await callApi(request);
  if (!result.ok) throw new ApiError(result);
  return result.data;
}

export const getData = (url, params) => run(client.get(url, { params }));
// config 예: { timeout: 60000 }  (AI 응답처럼 오래 걸리는 요청)
export const postData = (url, body, config) => run(client.post(url, body, config));