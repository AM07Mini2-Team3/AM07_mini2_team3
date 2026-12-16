package com.workhelper.ai.service;

import com.workhelper.ai.tool.MyWorkTools;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class ChatService {

    private static final int MAX_QUESTION_LENGTH = 500;

    private final ChatClient chatClient;
    private final MyWorkTools myWorkTools;

    public ChatService(
            @Qualifier("workHelperChatClient") ChatClient chatClient,
            MyWorkTools myWorkTools
    ) {
        this.chatClient = chatClient;
        this.myWorkTools = myWorkTools;
    }

    public String ask(Long employeeId, String question) {

        validate(question);

        if (employeeId == null || employeeId <= 0) {
            throw new IllegalArgumentException(
                    "로그인 사용자 정보가 올바르지 않습니다."
            );
        }

        String answer = chatClient.prompt()
                .user(question)
                .tools(myWorkTools)
                .toolContext(Map.of("employeeId", employeeId))
                .call()
                .content();

        if (answer == null || answer.isBlank()) {
            throw new IllegalStateException(
                    "AI 답변을 생성하지 못했습니다."
            );
        }

        return answer;
    }

    private void validate(String question) {

        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException(
                    "질문을 입력해 주세요."
            );
        }

        if (question.length() > MAX_QUESTION_LENGTH) {
            throw new IllegalArgumentException(
                    "질문은 최대 500자까지 입력할 수 있습니다."
            );
        }
    }
}