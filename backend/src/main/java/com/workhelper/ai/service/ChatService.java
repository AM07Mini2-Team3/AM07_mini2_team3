package com.workhelper.ai.service;

import org.springframework.ai.chat.client.ChatClient;

import java.util.Map;

public class ChatService {

    // 1. 최대 질문 길이 설정
    private static final int MAX_MESSAGE_LENGTH = 500;

    // 2. ChatClient 의존성 선언
    private final ChatClient chatClient;

    // 3. 생성자를 통한 의존성 전달
    public ChatService(ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    // 4. 사용자 질문 처리 및 AI 호출
    public String ask(Long employeeId, String message) {

        validate(message);

        if (employeeId == null || employeeId <= 0) {
            throw new IllegalArgumentException(
                    "로그인 사용자 정보가 올바르지 않습니다."
            );
        }

        String answer = chatClient.prompt()
                .user(message)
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

    // 5. 입력값 검증
    private void validate(String message) {

        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException(
                    "질문을 입력해 주세요."
            );
        }

        if (message.length() > MAX_MESSAGE_LENGTH) {
            throw new IllegalArgumentException(
                    "질문은 최대 500자까지 입력할 수 있습니다."
            );
        }
    }
}