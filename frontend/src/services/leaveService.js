import { getData } from './request.js';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { fetchAllPages, toPage } from '../utils/paging.js';

const fetchPage = (params) => getData('/leaves/me', params).then(toPage);

/** 최근 신청 (생성일 내림차순 첫 페이지) */
export const getMyLeaves = (params = { page: 0, size: 20 }) => fetchPage(params).then((p) => p.items);

/** 승인 대기 신청 전체 (모든 페이지) */
export const getMyPendingLeaves = () =>
  fetchAllPages((page) => fetchPage({ status: REQUEST_STATUS.PENDING, page, size: 50 })).then((items) =>
    items.filter((l) => l.status === REQUEST_STATUS.PENDING),
  );