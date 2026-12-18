package com.workhelper.ai.controller;

import com.workhelper.ai.service.ChatService;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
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
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ChatControllerTest {

    private ChatService chatService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {

        SecurityContextHolder.clearContext();

        chatService = mock(ChatService.class);

        ChatController chatController =
                new ChatController(chatService, 5, 20);

        mockMvc = MockMvcBuilders
                .standaloneSetup(chatController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(
                        new AuthenticationPrincipalArgumentResolver()
                )
                .build();
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private void login(Long employeeId) {

        LoginUser loginUser =
                new LoginUser(employeeId, "ROLE_EMPLOYEE");

        var authentication =
                UsernamePasswordAuthenticationToken.authenticated(
                        loginUser,
                        null,
                        List.of(
                                new SimpleGrantedAuthority("ROLE_EMPLOYEE")
                        )
                );

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);
    }

    // 1. 정상적인 챗봇 요청
    @Test
    void chatSuccess() throws Exception {

        login(1L);

        when(chatService.ask(1L, "내 연차 알려줘"))
                .thenReturn("현재 남은 연차는 10일입니다.");

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                            "question": "내 연차 알려줘"
                                        }
                                        """)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.answer")
                        .value("현재 남은 연차는 10일입니다."));

        verify(chatService).ask(1L, "내 연차 알려줘");
    }

    // 2. 외부에서 전달한 직원 ID가 조회 대상에 영향을 주지 않는지 검증
    @Test
    void useAuthenticatedEmployeeId() throws Exception {

        login(1L);

        when(chatService.ask(1L, "내 연차 알려줘"))
                .thenReturn("본인의 연차 정보입니다.");

        mockMvc.perform(
                        post("/api/chat")
                                .param("employeeId", "999")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                            "question": "내 연차 알려줘"
                                        }
                                        """)
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.answer")
                        .value("본인의 연차 정보입니다."));

        verify(chatService).validate("내 연차 알려줘");
        verify(chatService).ask(1L, "내 연차 알려줘");
        verifyNoMoreInteractions(chatService);
    }

    // 3. 인증되지 않은 사용자 요청 차단
    @Test
    void rejectUnauthenticatedUser() throws Exception {

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                            "question": "내 연차 알려줘"
                                        }
                                        """)
                )
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code")
                        .value("UNAUTHORIZED"));

        verifyNoInteractions(chatService);
    }

    // 4. 잘못된 인증 직원 ID 차단
    @Test
    void rejectInvalidEmployeeId() throws Exception {

        login(0L);

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                            "question": "내 연차 알려줘"
                                        }
                                        """)
                )
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code")
                        .value("UNAUTHORIZED"));

        verifyNoInteractions(chatService);
    }

    // 5. 질문 누락 처리
    @Test
    void rejectMissingQuestion() throws Exception {

        login(1L);

        when(chatService.ask(1L, null))
                .thenThrow(new BusinessException(
                        ErrorCode.INVALID_CHAT_INPUT
                ));

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}")
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code")
                        .value("INVALID_CHAT_INPUT"));

        verify(chatService).ask(1L, null);
    }

    // 6. 공백 질문 처리
    @Test
    void rejectBlankQuestion() throws Exception {

        login(1L);

        when(chatService.ask(1L, "   "))
                .thenThrow(new BusinessException(
                        ErrorCode.INVALID_CHAT_INPUT
                ));

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                            "question": "   "
                                        }
                                        """)
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code")
                        .value("INVALID_CHAT_INPUT"));

        verify(chatService).ask(1L, "   ");
    }

    // 7. 잘못된 JSON 요청 처리
    @Test
    void rejectMalformedJson() throws Exception {

        login(1L);

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"question\":")
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code")
                        .value("INVALID_INPUT"));

        verifyNoInteractions(chatService);
    }

    // 8. AI 호출 실패 처리
    @Test
    void handleAiError() throws Exception {

        login(1L);

        when(chatService.ask(1L, "내 연차 알려줘"))
                .thenThrow(new BusinessException(
                        ErrorCode.AI_ERROR
                ));

        mockMvc.perform(
                        post("/api/chat")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {
                                            "question": "내 연차 알려줘"
                                        }
                                        """)
                )
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code")
                        .value("AI_ERROR"));

        verify(chatService).ask(1L, "내 연차 알려줘");
    }
}