package com.workhelper.ai.controller;

import com.workhelper.ai.dto.ChatRequest;
import com.workhelper.ai.dto.ChatResponse;
import com.workhelper.ai.service.ChatService;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.security.CurrentEmployeeId;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ApiResponse<ChatResponse> chat(
            @AuthenticationPrincipal(expression = "id") Long employeeId,
            @RequestBody ChatRequest request
    ) {

        Long currentEmployeeId =
                CurrentEmployeeId.from(employeeId);

        String answer = chatService.ask(
                currentEmployeeId,
                request.question()
        );

        return ApiResponse.success(
                new ChatResponse(answer)
        );
    }
}