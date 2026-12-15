package com.workhelper.exception;

import java.util.Objects;

/** 업무 오류 코드를 포함해 서비스 계층의 예외를 전달합니다. */
public class BusinessException extends RuntimeException {

	private final ErrorCode errorCode;

	public BusinessException(ErrorCode errorCode) {
		super(Objects.requireNonNull(errorCode, "errorCode must not be null").getMessage());
		this.errorCode = errorCode;
	}

	public ErrorCode getErrorCode() {
		return errorCode;
	}
}
