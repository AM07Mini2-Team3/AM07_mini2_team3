package com.workhelper.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

        // 공통 오류
        INVALID_INPUT(
                        "입력값이 올바르지 않습니다.",
                        HttpStatus.BAD_REQUEST),
        UNSUPPORTED_MEDIA_TYPE(
                        "지원하지 않는 요청 형식입니다.",
                        HttpStatus.UNSUPPORTED_MEDIA_TYPE),
        NOT_FOUND(
                        "대상을 찾을 수 없습니다.",
                        HttpStatus.NOT_FOUND),
        INTERNAL_SERVER_ERROR(
                        "서버 내부 오류가 발생했습니다.",
                        HttpStatus.INTERNAL_SERVER_ERROR),

        // 인증 및 인가 오류
        LOGIN_FAILED(
                        "이메일 또는 비밀번호가 올바르지 않습니다.",
                        HttpStatus.UNAUTHORIZED),
        LOGIN_BLOCKED(
                        "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
                        HttpStatus.TOO_MANY_REQUESTS),
        LOGIN_UNAVAILABLE(
                        "현재 로그인 요청이 많습니다. 잠시 후 다시 시도해 주세요.",
                        HttpStatus.SERVICE_UNAVAILABLE),
        UNAUTHORIZED(
                        "인증이 필요합니다.",
                        HttpStatus.UNAUTHORIZED),
        FORBIDDEN(
                        "접근 권한이 없습니다.",
                        HttpStatus.FORBIDDEN),
        DUPLICATE_EMAIL(
                        "이미 가입된 이메일입니다.",
                        HttpStatus.CONFLICT),

        // 휴가 및 비품 관련 오류
        INVALID_DATE_RANGE(
                        "날짜 범위가 올바르지 않습니다.",
                        HttpStatus.BAD_REQUEST),
        INSUFFICIENT_LEAVE(
                        "잔여 휴가가 부족합니다.",
                        HttpStatus.BAD_REQUEST),
        INVALID_STATUS(
                        "처리할 수 없는 상태입니다.",
                        HttpStatus.CONFLICT),

        // AI 관련 오류
        INVALID_CHAT_INPUT(
                        "챗봇 질문이 올바르지 않습니다.",
                        HttpStatus.BAD_REQUEST),
        AI_ERROR(
                        "잠시 후 다시 시도해 주세요.",
                        HttpStatus.BAD_GATEWAY),

        // 문서 적재 오류
        INVALID_DOCUMENT(
                        "MD·TXT·PDF 문서(최대 5MB)와 분류(regulation, welfare)를 확인해 주세요.",
                        HttpStatus.BAD_REQUEST),
        DOCUMENT_INGEST_FAILED(
                        "문서를 적재하지 못했습니다. 잠시 후 다시 시도해 주세요.",
                        HttpStatus.BAD_GATEWAY);

        private final String message;
        private final HttpStatus httpStatus;
}