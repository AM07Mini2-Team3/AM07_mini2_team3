package com.workhelper.security;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

public final class CurrentEmployeeId {

	private CurrentEmployeeId() {
	}

	public static Long from(Long employeeId) {
		if (employeeId != null && employeeId > 0) {
			return employeeId;
		}
		throw new BusinessException(ErrorCode.UNAUTHORIZED);
	}
}
