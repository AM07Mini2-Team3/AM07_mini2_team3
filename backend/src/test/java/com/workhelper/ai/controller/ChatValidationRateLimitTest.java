package com.workhelper.ai.controller;

import com.workhelper.ai.service.ChatService;
import com.workhelper.exception.GlobalExceptionHandler;
import com.workhelper.security.LoginUser;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * 실제 ChatService.validate()를 거치는 HTTP 경로에서 "검증 실패는 한도를 쓰지 않는다"를 확인합니다.
 * ask()만 대체하므로 AI 호출 없이 검증과 한도 로직이 실제 코드로 동작합니다.
 */
class ChatValidationRateLimitTest {

    private final AtomicInteger modelCalls = new AtomicInteger();
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        // 1분에 직원당 1회, 전체 1회. validate()는 실제 구현을 그대로 씁니다.
        ChatService service = new ChatService(null, null) {
            @Override
            public String ask(Long employeeId, String question) {
                validate(question);
                modelCalls.incrementAndGet();
                return "답변";
            }
        };
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ChatController(service, 1, 1))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .build();
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private void login(Long employeeId) {
        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                new LoginUser(employeeId, "ROLE_EMPLOYEE"), null,
                List.of(new SimpleGrantedAuthority("ROLE_EMPLOYEE")));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private ResultActions ask(Long employeeId, String question) throws Exception {
        login(employeeId);
        return mockMvc.perform(post("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":" + (question == null ? "null" : "\"" + question + "\"") + "}"));
    }

    @Test
    void blankQuestionsReturn400AndDoNotUseTheBudget() throws Exception {
        for (int i = 0; i < 3; i++) {
            ask(1L, "   ").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.code").value("INVALID_CHAT_INPUT"));
        }
        // 빈 질문 3번이 한도를 쓰지 않았으므로 다른 직원의 정상 질문이 통과해야 합니다.
        ask(2L, "연차 알려줘").andExpect(status().isOk());
        assertEquals(1, modelCalls.get());
    }

    @Test
    void missingQuestionReturns400BeforeLimitCheck() throws Exception {
        ask(1L, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_CHAT_INPUT"));
        ask(2L, "연차 알려줘").andExpect(status().isOk());
    }

    @Test
    void invalidQuestionAfterLimitExhaustedStillReturns400NotWhile429() throws Exception {
        ask(1L, "연차 알려줘").andExpect(status().isOk());

        // 한도를 다 쓴 뒤에도 잘못된 입력은 검증 단계에서 400으로 끝나야 합니다.
        ask(1L, "   ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_CHAT_INPUT"));
        // 같은 직원의 정상 질문은 한도 때문에 429입니다.
        ask(1L, "연차 알려줘").andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "60"))
                .andExpect(jsonPath("$.error.code").value("CHAT_RATE_LIMIT"));
        assertEquals(1, modelCalls.get());
    }
}
