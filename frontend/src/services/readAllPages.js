/*
 * 페이지로 나뉜 목록을 끝까지 받아 한 배열로 합치는 도우미 (관리자 승인 화면, 휴가 캘린더)
 * 목록 API가 정렬을 고르지 못하거나 캘린더처럼 전체가 필요할 때 씁니다.
 */

const PAGE_SIZE_MAX = 50; // 백엔드 목록 size 최대값
const PAGE_LIMIT = 20; // 전체 조회 안전장치 (최대 1000건)
const READ_ATTEMPTS = 3;

/** 한 상태의 목록을 페이지 끝까지 한 번 읽음. 읽는 동안 전체 건수가 바뀌었으면 changed */
async function readPages(getPage, status) {
  const byId = new Map(); // 앞 페이지 항목이 밀려 다음 페이지에 또 나오면 하나만 남김
  let firstTotal = null;
  let changed = false;
  for (let page = 0; page < PAGE_LIMIT; page += 1) {
    const result = await getPage({ status, page, size: PAGE_SIZE_MAX });
    if (!result.ok) return result;
    const total = result.data?.totalElements ?? 0;
    if (firstTotal == null) firstTotal = total;
    else if (total !== firstTotal) changed = true;
    for (const item of result.data?.content ?? []) byId.set(item.id, item);
    if (page + 1 >= (result.data?.totalPages ?? 0)) break;
  }
  return { ok: true, data: [...byId.values()], changed };
}

/**
 * 한 상태의 목록을 페이지 끝까지 받아 배열로 합칩니다.
 * 페이지를 넘기는 사이 다른 사람이 처리하면 목록이 당겨져 한 건을 건너뛸 수 있어, 전체 건수가 바뀌면 처음부터 다시 읽습니다.
 * (완전히 막으려면 서버가 한 번에 주거나 커서 방식이어야 함. 여러 번 바뀌면 마지막으로 읽은 목록을 씀)
 * @param {(query: { status: string, page: number, size: number }) => Promise<import('../types.js').ApiResult>} getPage
 * @param {string} status
 * @returns {Promise<import('../types.js').ApiResult>} 성공 data는 항목 배열
 */
export async function readAllPages(getPage, status) {
  let result;
  for (let attempt = 0; attempt < READ_ATTEMPTS; attempt += 1) {
    result = await readPages(getPage, status);
    if (!result.ok || !result.changed) break;
  }
  return result.ok ? { ok: true, data: result.data } : result;
}

/**
 * 여러 상태의 목록을 순서대로 받아 id로 합칩니다. 같은 id면 뒤에 받은 상태 쪽을 남깁니다.
 * 캘린더는 ['PENDING', 'APPROVED'] 순서로 부릅니다. 그 사이 승인된 신청은 뒤에 받는 승인 목록에 들어 있어 빠지지 않습니다.
 * (동시에 받으면 그 사이 승인된 신청이 양쪽에서 빠질 수 있음)
 * @param {Parameters<typeof readAllPages>[0]} getPage
 * @param {string[]} statuses
 */
export async function readAllPagesByStatuses(getPage, statuses) {
  const byId = new Map();
  for (const status of statuses) {
    const result = await readAllPages(getPage, status);
    if (!result.ok) return result;
    for (const item of result.data) byId.set(item.id, item);
  }
  return { ok: true, data: [...byId.values()] };
}
