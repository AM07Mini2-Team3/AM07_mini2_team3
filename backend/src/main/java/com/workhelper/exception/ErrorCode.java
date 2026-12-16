package com.workhelper.exception;

import org.springframework.http.HttpStatus;

/** 업무 처리 중 발생하는 오류 코드와 HTTP 응답 정보를 정의합니다. */
public enum ErrorCode {
	INVALID_STATUS(HttpStatus.BAD_REQUEST, "요청 상태를 변경할 수 없습니다.");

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
