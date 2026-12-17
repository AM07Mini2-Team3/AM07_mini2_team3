package com.workhelper.ai.controller;

import com.workhelper.ai.service.DocumentDraftService;
import com.workhelper.dto.common.ApiResponse;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DocumentDraftController {
    public record DraftRequest(String type, String notes) {}
    public record DraftResponse(String content) {}

    private final DocumentDraftService service;

    public DocumentDraftController(DocumentDraftService service) {
        this.service = service;
    }

    @PostMapping("/api/documents/draft")
    public ApiResponse<DraftResponse> draft(@RequestBody DraftRequest request) {
        return ApiResponse.success(new DraftResponse(service.generate(request.type(), request.notes())));
    }
}
