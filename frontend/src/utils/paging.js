// 목록 응답 → { items, totalPages }
// 배열 / Page({content, totalPages}) / Page DTO({content, page:{totalPages}}) 모두 지원
export const toPage = (data) => {
  if (Array.isArray(data)) return { items: data, totalPages: 1 };
  return {
    items: data?.content ?? data?.items ?? [],
    totalPages: data?.totalPages ?? data?.page?.totalPages ?? 1,
  };
};

// 모든 페이지를 이어서 읽습니다. fetchPage(page) => { items, totalPages }
export async function fetchAllPages(fetchPage, maxPages = 20) {
  const all = [];
  for (let page = 0; page < maxPages; page += 1) {
    const { items, totalPages } = await fetchPage(page);
    all.push(...items);
    if (page + 1 >= totalPages) break;
  }
  return all;
}