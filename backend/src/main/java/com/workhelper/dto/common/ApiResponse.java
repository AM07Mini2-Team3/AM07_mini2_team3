package com.workhelper.dto.common;

import java.util.Map;

import org.jspecify.annotations.Nullable;

import com.fasterxml.jackson.annotation.JsonInclude;

/** 모든 API의 성공·오류 응답을 공통 형식으로 감쌉니다. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(boolean success, @Nullable T data, @Nullable String message, @Nullable ApiError error) {

	/** 데이터를 포함한 성공 응답을 생성합니다. */
	public static <T> ApiResponse<T> success(T data) {
		return success(data, "");
	}

	/** 데이터와 메시지를 포함한 성공 응답을 생성합니다. */
	public static <T> ApiResponse<T> success(T data, String message) {
		return new ApiResponse<>(true, data, message, null);
	}

	/** 데이터 없이 메시지만 포함한 성공 응답을 생성합니다. */
	public static ApiResponse<Void> successMessage(String message) {
		return new ApiResponse<>(true, null, message, null);
	}

	/** 필드별 상세 정보가 없는 오류 응답을 생성합니다. */
	public static ApiResponse<Void> error(String code, String message) {
		return error(code, message, null);
	}

	/** 필드별 검증 오류를 포함한 응답을 생성합니다. */
	public static ApiResponse<Void> error(String code, String message, Map<String, String> fields) {
		return error(new ApiError(code, message, fields));
	}

	/** 공통 오류 정보를 담은 응답을 생성합니다. */
	public static ApiResponse<Void> error(ApiError error) {
		return new ApiResponse<>(false, null, null, error);
	}
}
