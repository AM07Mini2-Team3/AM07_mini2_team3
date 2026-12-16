package com.workhelper.exception;

import com.workhelper.dto.ApiResponse;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

        // 비즈니스 로직 오류
        @ExceptionHandler(BusinessException.class)
        public ResponseEntity<ApiResponse<Void>> handleBusinessException(
                        BusinessException e) {

                ErrorCode errorCode = e.getErrorCode();

                if (errorCode == ErrorCode.INVALID_INPUT
                                && e.getFields() != null) {

                        return ResponseEntity.badRequest()
                                        .body(ApiResponse.error(
                                                        errorCode.name(),
                                                        e.getMessage(),
                                                        e.getFields()));
                }

                return createErrorResponse(
                                errorCode.getHttpStatus(),
                                errorCode.name(),
                                e.getMessage());
        }

        // 입력값 검증 오류 (@Valid)
        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<ApiResponse<Void>> handleValidationException(
                        MethodArgumentNotValidException e) {
                Map<String, String> errors = new HashMap<>();

                e.getBindingResult()
                                .getFieldErrors()
                                .forEach(error -> errors.put(
                                                error.getField(),
                                                error.getDefaultMessage()));

                return ResponseEntity.badRequest()
                                .body(ApiResponse.error(
                                                ErrorCode.INVALID_INPUT.name(),
                                                ErrorCode.INVALID_INPUT.getMessage(),
                                                errors));
        }

        // 메서드 파라미터 검증 오류
        @ExceptionHandler(HandlerMethodValidationException.class)
        public ResponseEntity<ApiResponse<Void>> handleMethodValidationException(
                        HandlerMethodValidationException e) {
                HttpStatusCode status = e.getStatusCode();

                // 입력값 검증 실패는 400, 반환값 검증 실패는 일반적으로 500
                ErrorCode errorCode = status.is4xxClientError()
                                ? ErrorCode.INVALID_INPUT
                                : ErrorCode.INTERNAL_SERVER_ERROR;

                if (status.is5xxServerError()) {
                        log.error("메서드 반환값 검증 오류 발생", e);
                }

                return createErrorResponse(
                                status,
                                errorCode.name(),
                                errorCode.getMessage());
        }

        // 잘못된 JSON 요청
        @ExceptionHandler(HttpMessageNotReadableException.class)
        public ResponseEntity<ApiResponse<Void>> handleInvalidJson(
                        HttpMessageNotReadableException e) {
                return createErrorResponse(ErrorCode.INVALID_INPUT);
        }

        // 요청 인자의 타입 불일치 (400)
        @ExceptionHandler(MethodArgumentTypeMismatchException.class)
        public ResponseEntity<ApiResponse<Void>> handleTypeMismatch(
                        MethodArgumentTypeMismatchException e) {
                return createErrorResponse(ErrorCode.INVALID_INPUT);
        }

        // 파일 업로드 크기 초과 (413)
        @ExceptionHandler(MaxUploadSizeExceededException.class)
        public ResponseEntity<ApiResponse<Void>> handleMaxUploadSizeExceeded(
                        MaxUploadSizeExceededException e) {
                return createErrorResponse(
                                e.getStatusCode(),
                                "FILE_TOO_LARGE",
                                "파일 업로드 허용 크기를 초과했습니다.");
        }

        // 지원하지 않는 Content-Type (415)
        @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
        public ResponseEntity<ApiResponse<Void>> handleUnsupportedMediaType(
                        HttpMediaTypeNotSupportedException e) {
                return createErrorResponse(ErrorCode.UNSUPPORTED_MEDIA_TYPE);
        }

        // ResponseStatusException의 HTTP 상태 코드 유지
        @ExceptionHandler(ResponseStatusException.class)
        public ResponseEntity<ApiResponse<Void>> handleResponseStatusException(
                        ResponseStatusException e) {
                HttpStatusCode status = e.getStatusCode();

                // 서버 내부 오류의 상세 내용은 로그에만 기록
                if (status.is5xxServerError()) {
                        log.error("HTTP 상태 예외 발생", e);

                        return createErrorResponse(
                                        status,
                                        ErrorCode.INTERNAL_SERVER_ERROR.name(),
                                        ErrorCode.INTERNAL_SERVER_ERROR.getMessage());
                }

                HttpStatus httpStatus = HttpStatus.resolve(status.value());

                String code = httpStatus != null
                                ? httpStatus.name()
                                : "HTTP_" + status.value();

                String message = e.getReason();

                if (message == null || message.isBlank()) {
                        message = httpStatus != null
                                        ? httpStatus.getReasonPhrase()
                                        : "요청을 처리할 수 없습니다.";
                }

                return createErrorResponse(status, code, message);
        }

        // 인증 오류 (401)
        @ExceptionHandler(AuthenticationException.class)
        public ResponseEntity<ApiResponse<Void>> handleAuthenticationException(
                        AuthenticationException e) {
                return createErrorResponse(ErrorCode.UNAUTHORIZED);
        }

        // 접근 권한 오류 (403)
        @ExceptionHandler(AccessDeniedException.class)
        public ResponseEntity<ApiResponse<Void>> handleAccessDeniedException(
                        AccessDeniedException e) {
                return createErrorResponse(ErrorCode.FORBIDDEN);
        }

        // 예상하지 못한 서버 오류 (500)
        @ExceptionHandler(RuntimeException.class)
        public ResponseEntity<ApiResponse<Void>> handleRuntimeException(
                        RuntimeException e) {
                log.error("서버 내부 오류 발생", e);

                return createErrorResponse(ErrorCode.INTERNAL_SERVER_ERROR);
        }

        // 공통 오류 응답 생성 (ErrorCode)
        private ResponseEntity<ApiResponse<Void>> createErrorResponse(
                        ErrorCode errorCode) {
                return createErrorResponse(
                                errorCode.getHttpStatus(),
                                errorCode.name(),
                                errorCode.getMessage());
        }

        // 공통 오류 응답 생성 (HTTP 상태 코드 직접 지정)
        private ResponseEntity<ApiResponse<Void>> createErrorResponse(
                        HttpStatusCode status,
                        String code,
                        String message) {
                ResponseEntity.BodyBuilder response = ResponseEntity.status(status);

                // HTTP 401 응답에 Bearer 인증 헤더 추가
                if (status.value() == HttpStatus.UNAUTHORIZED.value()) {
                        response.header(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
                }

                return response.body(ApiResponse.error(code, message));
        }
}