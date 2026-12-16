import { getData } from './request.js';
import { toPage } from '../utils/paging.js';
import { normalizeNotice } from '../utils/requests.js';

export const getNotices = (params = { page: 0, size: 3 }) =>
  getData('/notices', params).then((data) => toPage(data).items.map(normalizeNotice));