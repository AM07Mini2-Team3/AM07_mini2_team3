package com.workhelper.ai.controller;

import com.workhelper.ai.dto.ChatRequest;
import com.workhelper.ai.dto.ChatResponse;
import com.workhelper.ai.service.ChatService;

public class ChatController {

    // 1. ChatService 의존성 선언
    private final ChatService chatService;

    // 2. 생성자를 통한 의존성 전달
    public ChatController(ChatService chatService) {

        this.chatService = chatService;
    }

    // 3. 사용자 질문 처리
    public ChatResponse chat(
            Long employeeId,
            ChatRequest request
    ) {
        String answer = chatService.ask(
                employeeId,
                request.question()
        );

        return new ChatResponse(answer);
    }
}