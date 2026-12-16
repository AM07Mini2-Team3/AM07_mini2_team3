import api, { toPage, unwrap } from './api.js';
import { normalizeNotice } from '../utils/requests.js';

export const getNotices = (params = { page: 0, size: 3 }) =>
  api.get('/notices', { params }).then((r) => toPage(unwrap(r)).items.map(normalizeNotice));