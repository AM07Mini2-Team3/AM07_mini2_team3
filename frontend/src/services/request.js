import api, { unwrap } from './api.js';

// 서비스는 이 두 함수만 사용합니다. 응답 외피를 벗긴 data를 돌려주고, 실패하면 throw 합니다.
export const getData = (url, params) => api.get(url, { params }).then(unwrap);
export const postData = (url, body) => api.post(url, body).then(unwrap);