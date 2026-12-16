package com.workhelper.dto.common;

import org.springframework.lang.Nullable;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(boolean success, @Nullable T data, @Nullable String message, @Nullable ApiError error) {

	public static <T> ApiResponse<T> success(T data) {
		return new ApiResponse<>(true, data, "", null);
	}

	public static ApiResponse<Void> successMessage(String message) {
		return new ApiResponse<>(true, null, message, null);
	}

	public static ApiResponse<Void> error(ApiError error) {
		return new ApiResponse<>(false, null, null, error);
	}
}
