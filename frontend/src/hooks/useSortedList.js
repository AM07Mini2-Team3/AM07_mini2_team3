import { useCallback, useEffect, useState } from 'react';

/**
 * 상태별 전체 목록을 받아 화면에서 정렬하고 페이지를 나눕니다. (관리자 승인 목록)
 * 서버 목록이 신청일 최신순 고정이라, 정렬을 바꾸려면 페이지가 아니라 전체를 받아야 순서가 맞습니다.
 * 정렬·페이지를 바꿀 때는 다시 받지 않고, 상태를 바꾸거나 reload할 때만 다시 받습니다.
 *
 * @param {(status: string) => Promise<import('../types.js').ApiResult>} fetchAll services 함수. 성공 data는 배열
 * @param {{ sorts: { value: string, label: string, compare: (a: object, b: object) => number }[], size?: number, initialStatus?: string }} options
 *   sorts의 첫 번째가 기본 정렬
 *
 * 사용 예:
 * const list = useSortedList(getAllAdminLeaveRequests, { sorts: LEAVE_SORTS, initialStatus: 'PENDING' });
 * list.items(현재 페이지), list.sort, list.setSort('upcoming'), list.setStatus('APPROVED'), list.setPage(1), list.reload()
 */
export function useSortedList(fetchAll, { sorts, size = 10, initialStatus = '' }) {
  const [status, setStatusState] = useState(initialStatus);
  const [sort, setSortState] = useState(sorts[0].value);
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: [], error: null });

  // 결과가 지금 조건의 응답인지 key로 구분 → 불러오는 중 여부를 effect 안 setState 없이 계산
  const key = `${status}|${version}`;
  const loading = result.key !== key;

  useEffect(() => {
    let alive = true;
    fetchAll(status).then((response) => {
      if (!alive) return;
      setResult({ key, data: response.ok ? response.data : [], error: response.ok ? null : response });
    });
    return () => {
      alive = false;
    };
  }, [fetchAll, status, key]);

  const setStatus = useCallback((next) => {
    setStatusState(next);
    setPage(0);
  }, []);
  const setSort = useCallback((next) => {
    setSortState(next);
    setPage(0);
  }, []);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const compare = (sorts.find((option) => option.value === sort) ?? sorts[0]).compare;
  const sorted = [...result.data].sort(compare);
  const totalPages = Math.ceil(sorted.length / size);
  // 처리로 마지막 페이지가 비면 그 앞 페이지를 보여 줌
  const currentPage = Math.min(page, Math.max(totalPages - 1, 0));

  return {
    items: sorted.slice(currentPage * size, (currentPage + 1) * size),
    status,
    sort,
    page: currentPage,
    totalPages,
    totalElements: sorted.length,
    loading,
    error: loading ? null : result.error,
    setStatus,
    setSort,
    setPage,
    reload,
  };
}
