package com.workhelper.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(
        boolean success,
        T data,
        String message,
        ErrorDetail error
) {

    // 성공 응답
    public static <T> ApiResponse<T> success(T data) {
        return success(data, "");
    }

    public static <T> ApiResponse<T> success(T data, String message) {
        return new ApiResponse<>(true, data, message, null);
    }

    // 실패 응답
    public static ApiResponse<Void> error(String code, String message) {
        return error(code, message, null);
    }

    // 입력값 검증 오류 응답
    public static ApiResponse<Void> error(
            String code,
            String message,
            Map<String, String> fields
    ) {
        return new ApiResponse<>(
                false,
                null,
                null,
                new ErrorDetail(code, message, fields)
        );
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ErrorDetail(
            String code,
            String message,
            Map<String, String> fields
    ) {
    }
}