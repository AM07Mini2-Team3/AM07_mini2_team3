package com.workhelper.ai.controller;

import com.workhelper.ai.dto.ChatRequest;
import com.workhelper.ai.dto.ChatResponse;
import com.workhelper.ai.service.ChatService;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.security.CurrentEmployeeId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;
    private final AiRateWindow window;

    public ChatController(
            ChatService chatService,
            @Value("${chat.per-user-per-minute:5}") int perUser,
            @Value("${chat.total-per-minute:20}") int total
    ) {
        this.chatService = chatService;
        this.window = new AiRateWindow(perUser, total);
    }

    @PostMapping
    public ResponseEntity<?> chat(
            @AuthenticationPrincipal(expression = "id") Long employeeId,
            @RequestBody ChatRequest request
    ) {

        Long currentEmployeeId =
                CurrentEmployeeId.from(employeeId);

        // 입력 검증을 먼저 끝내야 잘못된 질문이 다른 직원의 호출 한도를 차지하지 않습니다.
        chatService.validate(request.question());

        // AI 호출 전에 확인해야 한도를 넘긴 요청이 모델 비용을 쓰지 않습니다.
        if (!window.allow(currentEmployeeId)) {
            return ResponseEntity.status(429).header("Retry-After", "60")
                    .body(ApiResponse.error("CHAT_RATE_LIMIT",
                            "챗봇 질문이 너무 많습니다. 1분 후 다시 시도해 주세요."));
        }

        String answer = chatService.ask(
                currentEmployeeId,
                request.question()
        );

        return ResponseEntity.ok(ApiResponse.success(
                new ChatResponse(answer)
        ));
    }
}