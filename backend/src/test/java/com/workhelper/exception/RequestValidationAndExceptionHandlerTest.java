package com.workhelper.exception;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import com.workhelper.controller.AuthController;
import com.workhelper.dto.request.SignUpRequest;
import com.workhelper.service.AuthService;

class RequestValidationAndExceptionHandlerTest {

    private static LocalValidatorFactoryBean validator;

    private AuthService authService;
    private MockMvc mockMvc;

    @BeforeAll
    static void setUpValidator() {
        validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
    }

    @BeforeEach
    void setUp() {
        authService = mock(AuthService.class);

        mockMvc = MockMvcBuilders
                .standaloneSetup(new AuthController(authService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    // 잘못된 회원가입 요청이 필드별 오류로 반환되고 서비스 호출은 차단되는지 검증
    void rejectsInvalidSignupDtoWithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "not-an-email",
                                  "name": "",
                                  "verificationCode": "12",
                                  "password": "short",
                                  "passwordConfirm": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.error.fields.email").exists())
                .andExpect(jsonPath("$.error.fields.name").exists())
                .andExpect(jsonPath("$.error.fields.verificationCode").exists())
                .andExpect(jsonPath("$.error.fields.password").exists())
                .andExpect(jsonPath("$.error.fields.passwordConfirm").exists());

        verifyNoInteractions(authService);
    }

    @Test
    // JSON 형식 오류가 공통 INVALID_INPUT 응답으로 변환되는지 검증
    void mapsMalformedJsonToInvalidInputResponse() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.error.fields").doesNotExist());

        verifyNoInteractions(authService);
    }

    @Test
    // 업무 예외가 정의된 HTTP 상태 코드와 오류 코드로 반환되는지 검증
    void mapsBusinessExceptionToItsStatusAndCode() throws Exception {
        when(authService.signup(any(SignUpRequest.class)))
                .thenThrow(new BusinessException(ErrorCode.DUPLICATE_EMAIL));

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "new@example.com",
                                  "name": "홍길동",
                                  "verificationCode": "123456",
                                  "password": "Password123",
                                  "passwordConfirm": "Password123"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("DUPLICATE_EMAIL"))
                .andExpect(jsonPath("$.error.message").value(ErrorCode.DUPLICATE_EMAIL.getMessage()));
    }

    @Test
    // 예상하지 못한 예외의 내부 정보가 응답에 노출되지 않는지 검증
    void hidesUnexpectedExceptionDetailsInInternalErrorResponse() throws Exception {
        when(authService.signup(any(SignUpRequest.class)))
                .thenThrow(new IllegalStateException("internal implementation detail"));

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "new@example.com",
                                  "name": "홍길동",
                                  "verificationCode": "123456",
                                  "password": "Password123",
                                  "passwordConfirm": "Password123"
                                }
                                """))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("INTERNAL_SERVER_ERROR"))
                .andExpect(jsonPath("$.error.message").value(ErrorCode.INTERNAL_SERVER_ERROR.getMessage()))
                .andExpect(jsonPath("$.error.message").value(not(containsString(
                        "internal implementation detail"))));
    }
}
