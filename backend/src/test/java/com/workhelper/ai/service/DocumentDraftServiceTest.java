package com.workhelper.ai.service;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DocumentDraftServiceTest {
    private final ChatClient writer = mock(ChatClient.class, RETURNS_DEEP_STUBS);
    private final DocumentDraftService service;

    DocumentDraftServiceTest() {
        ChatClient.Builder builder = mock(ChatClient.Builder.class, RETURNS_SELF);
        when(builder.clone()).thenReturn(builder);
        when(builder.build()).thenReturn(writer);
        service = new DocumentDraftService(builder);
    }

    @Test
    void rejectsInvalidRequestsBeforeCallingAI() {
        assertThrows(BusinessException.class, () -> service.generate(null, "메모"));
        assertThrows(BusinessException.class, () -> service.generate("BAD", "메모"));
        assertThrows(BusinessException.class, () -> service.generate("NOTICE", "  "));
        assertThrows(BusinessException.class, () -> service.generate("REPORT", "가".repeat(3001)));
        verifyNoInteractions(writer);
    }

    @Test
    void createsDraftsFromNotes() {
        for (String type : new String[]{"REPORT", "MINUTES", "NOTICE"}) {
            when(writer.prompt().user(contains("테스트 완료")).call().content()).thenReturn(" 초안 ");
            assertEquals("초안", service.generate(type, "테스트 완료"));
        }
    }

    @Test
    void rejectsEmptyReplyAndProviderFailure() {
        when(writer.prompt().user(anyString()).call().content())
                .thenReturn(" ").thenThrow(new RuntimeException());
        for (int attempt = 0; attempt < 2; attempt++) {
            var error = assertThrows(BusinessException.class, () -> service.generate("REPORT", "가".repeat(3000)));
            assertEquals(ErrorCode.AI_ERROR, error.getErrorCode());
        }
    }
}
