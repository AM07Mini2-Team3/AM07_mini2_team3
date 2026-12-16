package com.workhelper.security;

import org.springframework.security.core.Authentication;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

public final class CurrentEmployeeId {

	private CurrentEmployeeId() {
	}

	public static Long from(Authentication authentication) {
		if (authentication == null || !authentication.isAuthenticated()) {
			throw new BusinessException(ErrorCode.UNAUTHORIZED);
		}
		try {
			long id = Long.parseLong(authentication.getName());
			if (id > 0) {
				return id;
			}
		} catch (NumberFormatException ignored) {
			// A missing or malformed subject is an authentication failure.
		}
		throw new BusinessException(ErrorCode.UNAUTHORIZED);
	}
}
