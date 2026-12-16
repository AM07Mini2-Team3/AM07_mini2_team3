import api, { toList } from './api.js';

export const getMySupplies = (params = { page: 0, size: 20 }) =>
  api.get('/supplies/me', { params }).then((r) => toList(r.data));