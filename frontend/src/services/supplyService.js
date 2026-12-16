import { getData } from './request.js';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { fetchAllPages, toPage } from '../utils/paging.js';

const fetchPage = (params) => getData('/supplies/me', params).then(toPage);

export const getMySupplies = (params = { page: 0, size: 20 }) => fetchPage(params).then((p) => p.items);

export const getMyPendingSupplies = () =>
  fetchAllPages((page) => fetchPage({ status: REQUEST_STATUS.PENDING, page, size: 50 })).then((items) =>
    items.filter((s) => s.status === REQUEST_STATUS.PENDING),
  );