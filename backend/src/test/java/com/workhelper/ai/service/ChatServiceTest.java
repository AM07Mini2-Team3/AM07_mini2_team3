package com.workhelper.ai.service;

import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.workhelper.ai.tool.MyWorkTools;

class ChatServiceTest {

    // 1. 테스트용 ChatClient 생성
    private final ChatClient chatClient =
            mock(ChatClient.class);

    private final MyWorkTools myWorkTools =
            mock(MyWorkTools.class);

    // 2. 테스트 대상 객체 생성
    private final ChatService chatService =
            new ChatService(chatClient, myWorkTools);

    // 3. null 입력 테스트
    @Test
    void rejectNullMessage() {

        assertThrows(
                IllegalArgumentException.class,
                () -> chatService.ask(1L, null)
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 4. 빈 문자열 테스트
    @Test
    void rejectEmptyMessage() {

        assertThrows(
                IllegalArgumentException.class,
                () -> chatService.ask(1L, "")
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 5. 공백 입력 테스트
    @Test
    void rejectBlankMessage() {

        assertThrows(
                IllegalArgumentException.class,
                () -> chatService.ask(1L, "    ")
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 6. 500자 초과 입력 테스트
    @Test
    void rejectLongMessage() {

        String message = "가".repeat(501);

        assertThrows(
                IllegalArgumentException.class,
                () -> chatService.ask(1L, message)
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 7. 직원 ID 누락 테스트
    @Test
    void rejectNullEmployeeId() {

        assertThrows(
                IllegalArgumentException.class,
                () -> chatService.ask(null, "내 연차 알려줘")
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 8. 잘못된 직원 ID 테스트
    @Test
    void rejectInvalidEmployeeId() {

        assertThrows(
                IllegalArgumentException.class,
                () -> chatService.ask(0L, "내 연차 알려줘")
        );

        verifyNoInteractions(chatClient, myWorkTools);
    }

    // 9. 정상 입력 및 500자 경계값 테스트
    @Test
    void acceptMaxLengthMessage() {

        ChatClient mockClient =
                mock(ChatClient.class, RETURNS_DEEP_STUBS);

        ChatService service =
                new ChatService(mockClient, myWorkTools);

        String message = "가".repeat(500);

        when(mockClient.prompt()
                .user(message)
                .tools(myWorkTools)
                .toolContext(Map.of("employeeId", 1L))
                .call()
                .content())
                .thenReturn("정상 답변");

        String answer = service.ask(1L, message);

        assertEquals("정상 답변", answer);
    }
}