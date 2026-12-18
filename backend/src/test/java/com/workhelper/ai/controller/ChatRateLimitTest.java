package com.workhelper.ai.controller;

import com.workhelper.ai.dto.ChatRequest;
import com.workhelper.ai.service.ChatService;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class ChatRateLimitTest {

    @Test
    void returns429BeforeAnotherModelCallWhenEmployeeLimitIsReached() {
        var chatService = mock(ChatService.class);
        when(chatService.ask(7L, "연차 알려줘")).thenReturn("답변");
        var controller = new ChatController(chatService, 1, 2);
        var request = new ChatRequest("연차 알려줘");

        var first = controller.chat(7L, request);
        var second = controller.chat(7L, request);

        assertEquals(200, first.getStatusCode().value());
        assertEquals(429, second.getStatusCode().value());
        assertEquals("60", second.getHeaders().getFirst("Retry-After"));
        verify(chatService, times(1)).ask(7L, "연차 알려줘");
    }

    @Test
    void invalidQuestionDoesNotUseTheBudget() {
        var chatService = mock(ChatService.class);
        doThrow(new BusinessException(ErrorCode.INVALID_CHAT_INPUT))
                .when(chatService).validate("");
        when(chatService.ask(1L, "연차 알려줘")).thenReturn("답변");
        var controller = new ChatController(chatService, 1, 1);

        assertThrows(BusinessException.class,
                () -> controller.chat(1L, new ChatRequest("")));
        // 잘못된 질문이 한도를 쓰지 않았으므로 같은 한도 안에서 정상 질문이 통과해야 합니다.
        assertEquals(200, controller.chat(2L, new ChatRequest("연차 알려줘")).getStatusCode().value());
        verify(chatService, times(1)).ask(2L, "연차 알려줘");
    }

    @Test
    void sharedLimitAppliesAcrossEmployees() {
        var chatService = mock(ChatService.class);
        when(chatService.ask(anyLong(), anyString())).thenReturn("답변");
        var controller = new ChatController(chatService, 5, 2);
        var request = new ChatRequest("연차 알려줘");

        assertEquals(200, controller.chat(1L, request).getStatusCode().value());
        assertEquals(200, controller.chat(2L, request).getStatusCode().value());
        assertEquals(429, controller.chat(3L, request).getStatusCode().value());
        verify(chatService, times(2)).ask(anyLong(), anyString());
    }
}
