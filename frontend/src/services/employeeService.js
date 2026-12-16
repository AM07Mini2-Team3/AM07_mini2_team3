import api from './api.js';

// 예상 응답: { id, name, role, departmentName, position,
//             totalLeaveDays, usedLeaveDays, remainingLeaveDays }
export const getMe = () => api.get('/employees/me').then((r) => r.data);