import { describeSupply } from '../../../utils/adminRequests.js';
import AdminRequestList from './AdminRequestList.jsx';

const DETAIL_COLUMNS = [
  { key: 'item', header: '품목', render: (supply) => <span className="block min-w-28 break-words">{supply.itemName}</span> },
  { key: 'quantity', header: '수량', align: 'right', render: (supply) => <span className="whitespace-nowrap">{supply.quantity}개</span> },
];

/**
 * 관리자 비품 승인 목록: 품목·수량 열을 정해 AdminRequestList에 넘깁니다.
 * @param {object} props AdminRequestList props (목록 props + onApprove, onReject, busy)
 */
export default function AdminSupplyList(props) {
  return <AdminRequestList {...props} detailColumns={DETAIL_COLUMNS} describe={describeSupply} emptyTitle="비품 신청이 없어요" />;
}
