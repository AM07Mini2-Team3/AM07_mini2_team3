package com.workhelper.ai.controller;

import com.workhelper.ai.service.DocumentDraftService;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.security.CurrentEmployeeId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DocumentDraftController {
    public record DraftRequest(String type, String notes) {}
    public record DraftResponse(String content) {}

    private final DocumentDraftService service;
    private final AiRateWindow window;

    public DocumentDraftController(DocumentDraftService service,
            @Value("${draft.per-user-per-minute:5}") int perUser,
            @Value("${draft.total-per-minute:20}") int total) {
        this.service = service;
        this.window = new AiRateWindow(perUser, total);
    }

    @PostMapping("/api/documents/draft")
    public ResponseEntity<?> draft(@AuthenticationPrincipal(expression = "id") Long id,
            @RequestBody DraftRequest request) {
        long employee = CurrentEmployeeId.from(id);
        if (!window.allow(employee)) {
            return ResponseEntity.status(429).header("Retry-After", "60")
                    .body(ApiResponse.error("DRAFT_RATE_LIMIT", "초안 생성 요청이 많습니다. 1분 후 다시 시도하세요."));
        }
        return ResponseEntity.ok(ApiResponse.success(new DraftResponse(
                service.generate(request.type(), request.notes()))));
    }
}
