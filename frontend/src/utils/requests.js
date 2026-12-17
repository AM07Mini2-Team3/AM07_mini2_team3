import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { LEAVE_TYPE_LABEL } from '../constants/leaveType.js';

// 응답 → 홈 화면용 모양으로 맞춥니다. 백엔드 필드명이 다르면 이 파일만 고치면 됩니다.
const md = (iso) => (iso ? iso.slice(5, 10).replace('-', '.') : '');
const diffDays = (s, e) => Math.round((new Date(e) - new Date(s)) / 86400000) + 1;

export function normalizeLeave(l) {
  const type = l.leaveType ?? l.type;
  const half = type === 'HALF' || type === 'HALF_DAY';
  const start = l.startDate;
  const end = l.endDate ?? l.startDate;
  const days = l.days ?? l.leaveDays ?? (half ? 0.5 : diffDays(start, end));
  return {
    key: `leave-${l.id}`,
    kind: 'leave',
    title: l.reason || LEAVE_TYPE_LABEL[type] || '휴가',
    typeLabel: LEAVE_TYPE_LABEL[type] ?? '휴가',
    period: start === end ? `${md(start)} · ${days}일` : `${md(start)} – ${md(end)} · ${days}일`,
    days,
    status: l.status,
    rejectReason: l.rejectReason ?? l.rejectedReason,
    createdAt: l.createdAt ?? start,
  };
}

export function normalizeSupply(s) {
  return {
    key: `supply-${s.id}`,
    kind: 'supply',
    title: `${s.itemName ?? s.item ?? s.name} ${s.quantity}개`,
    typeLabel: '비품',
    period: `${md(s.createdAt)} 신청`,
    days: 0,
    status: s.status,
    rejectReason: s.rejectReason ?? s.rejectedReason,
    createdAt: s.createdAt,
  };
}

// 공지: NoticePreview가 읽는 이름으로 맞춥니다
export const normalizeNotice = (n) => ({
  ...n,
  pinned: n.pinned ?? n.isPinned ?? n.fixed ?? false,
  authorName: n.authorName ?? n.writerName ?? n.employeeName,
});

// 휴가·비품을 합쳐 대기 목록과 최근 처리 목록으로 나눕니다
export function splitRequests(leaves, supplies) {
  const all = [...leaves.map(normalizeLeave), ...supplies.map(normalizeSupply)].sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt)),
  );
  return {
    pending: all.filter((r) => r.status === REQUEST_STATUS.PENDING),
    recent: all.filter((r) => r.status !== REQUEST_STATUS.PENDING && r.status !== REQUEST_STATUS.CANCELED).slice(0, 3),
  };
}