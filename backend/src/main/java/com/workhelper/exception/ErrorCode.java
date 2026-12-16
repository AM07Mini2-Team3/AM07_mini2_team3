package com.workhelper.exception;

import org.springframework.http.HttpStatus;

/** 업무 오류 코드와 HTTP 응답 정보를 정의합니다. */
public enum ErrorCode {
	INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력값이 올바르지 않습니다."),
	INVALID_DATE_RANGE(HttpStatus.BAD_REQUEST, "휴가 기간이 올바르지 않습니다."),
	INSUFFICIENT_LEAVE(HttpStatus.BAD_REQUEST, "잔여 휴가 일수가 부족합니다."),
	UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "인증이 필요합니다."),
	FORBIDDEN(HttpStatus.FORBIDDEN, "요청에 접근할 권한이 없습니다."),
	NOT_FOUND(HttpStatus.NOT_FOUND, "요청한 정보를 찾을 수 없습니다."),
	INVALID_STATUS(HttpStatus.CONFLICT, "이미 처리되었거나 변경할 수 없는 신청입니다.");

	private final HttpStatus status;
	private final String message;

	ErrorCode(HttpStatus status, String message) {
		this.status = status;
		this.message = message;
	}

	public HttpStatus getStatus() {
		return status;
	}

	public String getMessage() {
		return message;
	}
}
