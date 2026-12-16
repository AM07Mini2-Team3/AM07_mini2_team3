import api, { toList } from './api.js';

export const getNotices = (params = { page: 0, size: 3 }) =>
  api.get('/notices', { params }).then((r) => toList(r.data));