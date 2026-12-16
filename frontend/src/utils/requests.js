import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { LEAVE_TYPE_LABEL } from '../constants/leaveType.js';

// 휴가/비품 신청 응답을 홈 화면용 한 가지 모양으로 맞춥니다.
// 백엔드 필드명이 다르면 이 파일만 고치면 됩니다.
const md = (iso) => (iso ? iso.slice(5, 10).replace('-', '.') : '');
const diffDays = (s, e) => Math.round((new Date(e) - new Date(s)) / 86400000) + 1;

export function normalizeLeave(l) {
  const half = l.type === 'HALF' || l.type === 'HALF_DAY';
  const days = l.days ?? (half ? 0.5 : diffDays(l.startDate, l.endDate));
  const same = l.startDate === l.endDate;
  return {
    key: `leave-${l.id}`,
    kind: 'leave',
    title: l.reason || LEAVE_TYPE_LABEL[l.type] || '휴가',
    typeLabel: LEAVE_TYPE_LABEL[l.type] ?? '휴가',
    period: same ? `${md(l.startDate)} · ${days}일` : `${md(l.startDate)} – ${md(l.endDate)} · ${days}일`,
    days,
    status: l.status,
    rejectReason: l.rejectReason,
    createdAt: l.createdAt ?? l.startDate,
  };
}

export function normalizeSupply(s) {
  return {
    key: `supply-${s.id}`,
    kind: 'supply',
    title: `${s.itemName ?? s.item} ${s.quantity}개`,
    typeLabel: '비품',
    period: `${md(s.createdAt)} 신청`,
    days: 0,
    status: s.status,
    rejectReason: s.rejectReason,
    createdAt: s.createdAt,
  };
}

export function splitRequests(leaves, supplies) {
  const all = [...leaves.map(normalizeLeave), ...supplies.map(normalizeSupply)].sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt)),
  );
  return {
    pending: all.filter((r) => r.status === REQUEST_STATUS.PENDING),
    recent: all.filter((r) => r.status !== REQUEST_STATUS.PENDING && r.status !== REQUEST_STATUS.CANCELED).slice(0, 3),
  };
}