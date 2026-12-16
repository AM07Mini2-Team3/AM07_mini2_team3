package com.workhelper.ai.service;

import com.workhelper.ai.tool.MyWorkTools;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.*;

class ChatServiceBeanTest {

    @Test
    void registersChatServiceAndInjectsQualifiedChatClient() {

        ChatClient workHelperChatClient =
                mock(ChatClient.class, RETURNS_DEEP_STUBS);

        ChatClient anotherChatClient =
                mock(ChatClient.class);

        MyWorkTools myWorkTools =
                mock(MyWorkTools.class);

        try (AnnotationConfigApplicationContext context =
                     new AnnotationConfigApplicationContext()) {

            context.registerBean(
                    "workHelperChatClient",
                    ChatClient.class,
                    () -> workHelperChatClient
            );

            context.registerBean(
                    "anotherChatClient",
                    ChatClient.class,
                    () -> anotherChatClient
            );

            context.registerBean(
                    MyWorkTools.class,
                    () -> myWorkTools
            );

            context.scan("com.workhelper.ai.service");

            context.refresh();

            ChatService chatService =
                    context.getBean(ChatService.class);

            assertNotNull(chatService);

            String question = "내 연차 며칠 남았어?";

            when(workHelperChatClient.prompt()
                    .user(question)
                    .tools(myWorkTools)
                    .toolContext(Map.of("employeeId", 1L))
                    .call()
                    .content())
                    .thenReturn("잔여 연차는 9.5일입니다.");

            String answer = chatService.ask(1L, question);

            assertEquals("잔여 연차는 9.5일입니다.", answer);

            verifyNoInteractions(anotherChatClient);
        }
    }
}