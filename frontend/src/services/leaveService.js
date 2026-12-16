import api, { toList } from './api.js';

export const getMyLeaves = (params = { page: 0, size: 20 }) =>
  api.get('/leaves/me', { params }).then((r) => toList(r.data));