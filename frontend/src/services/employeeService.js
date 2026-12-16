import api, { unwrap } from './api.js';

// 응답 필드: id, name, role, departmentName, position, totalLeave, usedLeave, remainingLeave
export const getMe = () => api.get('/employees/me').then(unwrap);