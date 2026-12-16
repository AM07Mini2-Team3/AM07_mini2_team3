package com.workhelper.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.validation.ConstraintViolationException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.workhelper.dto.common.ApiError;
import com.workhelper.dto.common.ApiResponse;

@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(BusinessException.class)
	public org.springframework.http.ResponseEntity<ApiResponse<Void>> handleBusinessException(
			BusinessException exception) {
		ErrorCode errorCode = exception.getErrorCode();
		return error(errorCode.getStatus(), errorCode.name(), errorCode.getMessage(), null);
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public org.springframework.http.ResponseEntity<ApiResponse<Void>> handleValidationException(
			MethodArgumentNotValidException exception) {
		Map<String, String> fields = new LinkedHashMap<>();
		for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
			fields.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
		}
		return error(HttpStatus.BAD_REQUEST, ErrorCode.INVALID_INPUT.name(),
				ErrorCode.INVALID_INPUT.getMessage(), fields);
	}

	@ExceptionHandler({ConstraintViolationException.class, HttpMessageNotReadableException.class,
			MethodArgumentTypeMismatchException.class, IllegalArgumentException.class})
	public org.springframework.http.ResponseEntity<ApiResponse<Void>> handleInvalidInput(Exception exception) {
		return error(HttpStatus.BAD_REQUEST, ErrorCode.INVALID_INPUT.name(),
				ErrorCode.INVALID_INPUT.getMessage(), null);
	}

	@ExceptionHandler(Exception.class)
	public org.springframework.http.ResponseEntity<ApiResponse<Void>> handleUnexpectedException(Exception exception) {
		log.error("Unexpected API error", exception);
		return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR",
				"서버 내부 오류가 발생했습니다.", null);
	}

	private org.springframework.http.ResponseEntity<ApiResponse<Void>> error(
			HttpStatus status, String code, String message, Map<String, String> fields) {
		return org.springframework.http.ResponseEntity.status(status)
				.body(ApiResponse.error(new ApiError(code, message, fields)));
	}
}
