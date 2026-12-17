package com.workhelper.ai.service;

import com.workhelper.ai.tool.MyWorkTools;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ChatServiceTest {

    private final ChatClient chatClient =
            mock(ChatClient.class);

    private final MyWorkTools myWorkTools =
            mock(MyWorkTools.class);

    private final ChatService chatService =
            new ChatService(chatClient, myWorkTools);

    // 1. null 질문 검증
    @Test
    void rejectNullMessage() {

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(1L, null)
        );

        assertEquals(
                ErrorCode.INVALID_CHAT_INPUT,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 2. 빈 문자열 질문 검증
    @Test
    void rejectEmptyMessage() {

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(1L, "")
        );

        assertEquals(
                ErrorCode.INVALID_CHAT_INPUT,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 3. 공백 질문 검증
    @Test
    void rejectBlankMessage() {

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(1L, "    ")
        );

        assertEquals(
                ErrorCode.INVALID_CHAT_INPUT,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 4. 최대 질문 길이 초과 검증
    @Test
    void rejectLongMessage() {

        String question = "가".repeat(501);

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(1L, question)
        );

        assertEquals(
                ErrorCode.INVALID_CHAT_INPUT,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 5. null 직원 ID 검증
    @Test
    void rejectNullEmployeeId() {

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(null, "내 연차 알려줘")
        );

        assertEquals(
                ErrorCode.UNAUTHORIZED,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 6. 직원 ID가 0인 경우 검증
    @Test
    void rejectInvalidEmployeeId() {

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(0L, "내 연차 알려줘")
        );

        assertEquals(
                ErrorCode.UNAUTHORIZED,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 7. 최대 길이 정상 입력 검증
    @Test
    void acceptMaxLengthMessage() {

        ChatClient mockClient =
                mock(ChatClient.class, RETURNS_DEEP_STUBS);

        ChatService service =
                new ChatService(mockClient, myWorkTools);

        String question = "가".repeat(500);

        when(mockClient.prompt()
                .user(question)
                .tools(myWorkTools)
                .toolContext(Map.of("employeeId", 1L))
                .call()
                .content())
                .thenReturn("정상 답변");

        assertEquals(
                "정상 답변",
                service.ask(1L, question)
        );
    }

    // 8. 음수 직원 ID 검증
    @Test
    void rejectNegativeEmployeeId() {

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> chatService.ask(-1L, "내 연차 알려줘")
        );

        assertEquals(
                ErrorCode.UNAUTHORIZED,
                exception.getErrorCode()
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 9. AI 응답이 null인 경우
    @Test
    void rejectNullAiResponse() {

        ChatClient mockClient =
                mock(ChatClient.class, RETURNS_DEEP_STUBS);

        ChatService service =
                new ChatService(mockClient, myWorkTools);

        String question = "내 연차 알려줘";

        when(mockClient.prompt()
                .user(question)
                .tools(myWorkTools)
                .toolContext(Map.of("employeeId", 1L))
                .call()
                .content())
                .thenReturn(null);

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service.ask(1L, question)
        );

        assertEquals(
                ErrorCode.AI_ERROR,
                exception.getErrorCode()
        );
    }

    // 10. AI 응답이 공백인 경우
    @Test
    void rejectBlankAiResponse() {

        ChatClient mockClient =
                mock(ChatClient.class, RETURNS_DEEP_STUBS);

        ChatService service =
                new ChatService(mockClient, myWorkTools);

        String question = "내 연차 알려줘";

        when(mockClient.prompt()
                .user(question)
                .tools(myWorkTools)
                .toolContext(Map.of("employeeId", 1L))
                .call()
                .content())
                .thenReturn("    ");

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service.ask(1L, question)
        );

        assertEquals(
                ErrorCode.AI_ERROR,
                exception.getErrorCode()
        );
    }

    // 11. AI 호출 중 예외 발생
    @Test
    void handleAiCallFailure() {

        ChatClient mockClient =
                mock(ChatClient.class, RETURNS_DEEP_STUBS);

        ChatService service =
                new ChatService(mockClient, myWorkTools);

        String question = "내 연차 알려줘";

        when(mockClient.prompt()
                .user(question)
                .tools(myWorkTools)
                .toolContext(Map.of("employeeId", 1L))
                .call())
                .thenThrow(
                        new RuntimeException("OpenAI API 호출 실패")
                );

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> service.ask(1L, question)
        );

        assertEquals(
                ErrorCode.AI_ERROR,
                exception.getErrorCode()
        );

        assertEquals(
                ErrorCode.AI_ERROR.getMessage(),
                exception.getMessage()
        );
    }
}