package com.workhelper.exception;

import lombok.Getter;

import java.util.Map;

@Getter
public class BusinessException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final ErrorCode errorCode;
    private final Map<String, String> fields;

    public BusinessException(ErrorCode errorCode) {
        this(errorCode, errorCode.getMessage(), null);
    }

    public BusinessException(
            ErrorCode errorCode,
            String message
    ) {
        this(errorCode, message, null);
    }

    public BusinessException(
            ErrorCode errorCode,
            String message,
            Map<String, String> fields
    ) {
        super(message);
        this.errorCode = errorCode;
        this.fields = fields;
    }
}