package com.workhelper.exception;

import org.springframework.http.HttpStatus;

/** 업무 오류 코드와 HTTP 응답 정보를 정의합니다. */
public enum ErrorCode {
    INVALID_INPUT("입력값이 올바르지 않습니다.", HttpStatus.BAD_REQUEST),
    UNSUPPORTED_MEDIA_TYPE("지원하지 않는 요청 형식입니다.", HttpStatus.UNSUPPORTED_MEDIA_TYPE),
    NOT_FOUND("요청한 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND),
    INTERNAL_SERVER_ERROR("서버 내부 오류가 발생했습니다.", HttpStatus.INTERNAL_SERVER_ERROR),

    LOGIN_FAILED("이메일 또는 비밀번호가 올바르지 않습니다.", HttpStatus.UNAUTHORIZED),
    LOGIN_BLOCKED("로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.", HttpStatus.TOO_MANY_REQUESTS),
    LOGIN_UNAVAILABLE("현재 로그인 요청이 많습니다. 잠시 후 다시 시도해 주세요.", HttpStatus.SERVICE_UNAVAILABLE),
    UNAUTHORIZED("인증이 필요합니다.", HttpStatus.UNAUTHORIZED),
    FORBIDDEN("요청에 접근할 권한이 없습니다.", HttpStatus.FORBIDDEN),
    DUPLICATE_EMAIL("이미 가입된 이메일입니다.", HttpStatus.CONFLICT),

    INVALID_DATE_RANGE("휴가 기간이 올바르지 않습니다.", HttpStatus.BAD_REQUEST),
    INSUFFICIENT_LEAVE("잔여 휴가 일수가 부족합니다.", HttpStatus.BAD_REQUEST),
    OVERLAPPING_LEAVE_REQUEST("기존 휴가 신청과 기간이 겹칩니다.", HttpStatus.CONFLICT),
    INVALID_STATUS("이미 처리되었거나 변경할 수 없는 신청입니다.", HttpStatus.CONFLICT),

    INVALID_CHAT_INPUT("챗봇 질문이 올바르지 않습니다.", HttpStatus.BAD_REQUEST),
    AI_ERROR("잠시 후 다시 시도해 주세요.", HttpStatus.BAD_GATEWAY),

    INVALID_DOCUMENT("MD·TXT·PDF 문서(최대 5MB)와 분류(regulation, welfare)를 확인해 주세요.", HttpStatus.BAD_REQUEST),
    DOCUMENT_NOT_FOUND("이미 삭제되었거나 등록되지 않은 문서입니다.", HttpStatus.NOT_FOUND),
    DOCUMENT_CHANGED("다른 변경이 있어 삭제하지 않았습니다. 최신 상태를 확인하세요.", HttpStatus.CONFLICT),
    DOCUMENT_DELETE_FAILED("문서를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.", HttpStatus.BAD_GATEWAY),
    DOCUMENT_INGEST_FAILED("문서를 적재하지 못했습니다. 잠시 후 다시 시도해 주세요.", HttpStatus.BAD_GATEWAY);

    private final String message;
    private final HttpStatus httpStatus;

    ErrorCode(String message, HttpStatus httpStatus) {
        this.message = message;
        this.httpStatus = httpStatus;
    }

    public String getMessage() {
        return message;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public HttpStatus getStatus() {
        return httpStatus;
    }
}
