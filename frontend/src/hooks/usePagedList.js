import { useCallback, useEffect, useState } from 'react';

/**
 * 상태 필터 + 페이지가 있는 목록 불러오기 (휴가·비품 신청 목록 공통)
 *
 * @param {(query: { status: string | null, page: number, size: number }) => Promise<import('../types.js').ApiResult>} fetchPage
 *   services 함수. 성공 data는 PageResponse(content, totalElements, totalPages, number, size)
 * @param {{ size?: number }} [options]
 *
 * 사용 예:
 * const list = usePagedList(getMyLeaveRequests);
 * list.items, list.loading, list.error, list.setStatus('PENDING'), list.setPage(1), list.reload(), list.resetToFirst()
 */
export function usePagedList(fetchPage, { size = 10 } = {}) {
  const [query, setQuery] = useState({ status: '', page: 0 });
  const [version, setVersion] = useState(0); // 같은 조건으로 다시 불러올 때 올림
  const [result, setResult] = useState({ key: null, data: null, error: null });

  // 결과가 지금 조건의 응답인지 key로 구분 → 불러오는 중 여부를 effect 안 setState 없이 계산
  const key = `${query.status}|${query.page}|${size}|${version}`;
  const loading = result.key !== key;

  useEffect(() => {
    let alive = true;
    fetchPage({ status: query.status || null, page: query.page, size }).then((response) => {
      if (!alive) return;
      // 마지막 페이지의 마지막 항목이 취소 등으로 빠져 빈 페이지가 되면 앞 페이지로
      if (response.ok && response.data?.content?.length === 0 && query.page > 0) {
        setQuery((previous) => ({ ...previous, page: previous.page - 1 }));
        return;
      }
      setResult({ key, data: response.ok ? response.data : null, error: response.ok ? null : response });
    });
    return () => {
      alive = false;
    };
  }, [fetchPage, query.status, query.page, size, key]);

  const setStatus = useCallback((status) => setQuery({ status, page: 0 }), []);
  const setPage = useCallback((page) => setQuery((previous) => ({ ...previous, page })), []);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  /** 새 신청 후: 전체 상태의 첫 페이지로 돌아가 최신 목록 표시 */
  const resetToFirst = useCallback(() => {
    setQuery({ status: '', page: 0 });
    setVersion((v) => v + 1);
  }, []);

  const data = result.data;
  return {
    items: data?.content ?? [],
    status: query.status,
    page: query.page,
    totalPages: data?.totalPages ?? 0,
    totalElements: data?.totalElements ?? 0,
    loading,
    error: loading ? null : result.error,
    setStatus,
    setPage,
    reload,
    resetToFirst,
  };
}
