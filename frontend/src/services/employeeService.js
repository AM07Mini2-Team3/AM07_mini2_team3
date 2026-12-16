import { getData } from './request.js';

// 응답 필드: id, name, role, departmentName, position, totalLeave, usedLeave, remainingLeave
export const getMe = () => getData('/employees/me');