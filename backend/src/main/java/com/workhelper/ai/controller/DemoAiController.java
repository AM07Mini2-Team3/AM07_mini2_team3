package com.workhelper.ai.controller;

import com.workhelper.ai.dto.ChatRequest;
import com.workhelper.ai.dto.ChatResponse;
import com.workhelper.ai.service.AiFailureLog;
import com.workhelper.ai.service.DocumentDraftService;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.service.AdminDemoService;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin-demo")
public class DemoAiController {
    private static final System.Logger LOG = System.getLogger(DemoAiController.class.getName());
    private final AdminDemoService demo;
    private final DocumentDraftService drafts;
    private final ChatClient chat;
    private final AiRateWindow budget = new AiRateWindow(5, 5);

    public DemoAiController(AdminDemoService demo, DocumentDraftService drafts, ChatModel model) {
        this.demo = demo;
        this.drafts = drafts;
        // 운영 RAG와 직원 조회 도구는 연결하지 않는다.
        this.chat = ChatClient.builder(model).defaultSystem("WorkHelper 관리자 체험용 AI입니다. 실제 회사 규정이나 운영 정보는 조회할 수 없습니다. "
                + "제공된 체험 데이터에 한해 답하고 알 수 없는 내용은 명확히 안내하세요. 한국어 400자 이내로 답하세요.").build();
    }

    private ResponseEntity<?> limited() {
        return ResponseEntity.status(429).header("Retry-After", "60")
                .body(ApiResponse.error("DEMO_AI_LIMIT", "체험 AI 사용량을 초과했습니다. 1분 뒤 다시 시도하세요."));
    }

    @PostMapping("/chat")
    ResponseEntity<?> chat(@RequestHeader(value="Authorization", defaultValue="") String auth, @RequestBody ChatRequest body) {
        var data = demo.workspace(auth);
        String question = body.question();
        if (question == null || question.isBlank() || question.length() > 500)
            throw new BusinessException(ErrorCode.INVALID_CHAT_INPUT);
        if (!budget.allow(0)) return limited();
        String answer;
        try {
            answer = chat.prompt().user("체험 계정 잔여 연차 " + data.me().remainingLeave()
                    + "일, 승인 대기 휴가 " + data.requests("leaves", false, null, 0, 1).totalElements()
                    + "건, 승인 대기 비품 " + data.requests("supplies", false, null, 0, 1).totalElements()
                    + "건. 질문: " + question).call().content();
        } catch (RuntimeException ex) {
            LOG.log(System.Logger.Level.WARNING, "DEMO_CHAT_FAILURE " + AiFailureLog.describe(ex));
            throw new BusinessException(ErrorCode.AI_ERROR);
        }
        if (answer == null || answer.isBlank()) {
            LOG.log(System.Logger.Level.WARNING, "DEMO_CHAT_FAILURE empty_response");
            throw new BusinessException(ErrorCode.AI_ERROR);
        }
        return ResponseEntity.ok(ApiResponse.success(new ChatResponse(answer)));
    }

    @PostMapping("/documents/draft")
    ResponseEntity<?> draft(@RequestHeader(value="Authorization", defaultValue="") String auth,
                            @RequestBody DocumentDraftController.DraftRequest body) {
        demo.workspace(auth);
        DocumentDraftService.validateInput(body.type(), body.notes());
        if (!budget.allow(0)) return limited();
        return ResponseEntity.ok(ApiResponse.success(new DocumentDraftController.DraftResponse(
                drafts.generate(body.type(), body.notes()))));
    }
}
