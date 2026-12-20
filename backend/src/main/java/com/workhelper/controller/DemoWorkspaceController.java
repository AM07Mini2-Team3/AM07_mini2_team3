package com.workhelper.controller;

import com.workhelper.ai.dto.DocumentSummary;
import com.workhelper.dto.*;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.dto.request.NoticeRequest;
import com.workhelper.entity.RequestStatus;
import com.workhelper.service.AdminDemoService;
import com.workhelper.service.DemoWorkspace;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin-demo")
@RequiredArgsConstructor
public class DemoWorkspaceController {
    private final AdminDemoService demo;

    // 모든 매핑에서 본문·파라미터 처리 전에 검증한다. 클라이언트가 세션을 직접 지정할 수 없다.
    @ModelAttribute
    void authenticate(HttpServletRequest request) {
        request.setAttribute("workspace", demo.workspace(request.getHeader("Authorization")));
    }

    @PostMapping("/logout")
    ApiResponse<Void> logout(@RequestHeader("Authorization") String header) {
        demo.logout(header);
        return ApiResponse.successMessage("체험 종료");
    }

    @PostMapping("/reset")
    ApiResponse<Void> reset(@RequestAttribute DemoWorkspace workspace) {
        workspace.reset();
        return ApiResponse.successMessage("초기화 완료");
    }

    @GetMapping("/employees/me")
    ApiResponse<?> me(@RequestAttribute DemoWorkspace workspace) {
        return ApiResponse.success(workspace.me());
    }

    @GetMapping("/admin/documents")
    ApiResponse<?> documents() {
        return ApiResponse.success(List.of(
                new DocumentSummary("regulation", "01_취업규칙.md", 12, "sample"),
                new DocumentSummary("regulation", "02_비품관리규정.md", 8, "sample"),
                new DocumentSummary("welfare", "03_복리후생안내.md", 6, "sample")));
    }

    @GetMapping("/notices")
    ApiResponse<?> notices(@RequestAttribute DemoWorkspace workspace,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.success(workspace.notices(page, size));
    }

    @GetMapping("/notices/{id}")
    ApiResponse<?> notice(@RequestAttribute DemoWorkspace workspace, @PathVariable long id) {
        return ApiResponse.success(workspace.notice(id));
    }

    @PostMapping("/notices")
    ApiResponse<?> create(@RequestAttribute DemoWorkspace workspace, @Valid @RequestBody NoticeRequest body) {
        return ApiResponse.success(workspace.saveNotice(null, body));
    }

    @PutMapping("/notices/{id}")
    ApiResponse<?> update(@RequestAttribute DemoWorkspace workspace, @PathVariable long id,
                          @Valid @RequestBody NoticeRequest body) {
        return ApiResponse.success(workspace.saveNotice(id, body));
    }

    @DeleteMapping("/notices/{id}")
    ApiResponse<Void> remove(@RequestAttribute DemoWorkspace workspace, @PathVariable long id) {
        workspace.removeNotice(id);
        return ApiResponse.successMessage("삭제 완료");
    }

    @GetMapping("/{type:leaves|supplies}/me")
    ApiResponse<?> mine(@RequestAttribute DemoWorkspace workspace, @PathVariable String type,
            @RequestParam(required = false) RequestStatus status, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.success(workspace.requests(type, true, status, page, size));
    }

    @GetMapping("/admin/{type:leaves|supplies}")
    ApiResponse<?> requests(@RequestAttribute DemoWorkspace workspace, @PathVariable String type,
            @RequestParam(defaultValue = "PENDING") RequestStatus status,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.success(workspace.requests(type, false, status, page, size));
    }

    @GetMapping("/leaves/{id:[0-9]+}")
    ApiResponse<?> leave(@RequestAttribute DemoWorkspace workspace, @PathVariable long id) {
        return ApiResponse.success(workspace.leave(id));
    }

    @PostMapping("/leaves")
    ApiResponse<?> leave(@RequestAttribute DemoWorkspace workspace, @Valid @RequestBody LeaveRequestCreateRequest body) {
        return ApiResponse.success(workspace.addLeave(body));
    }

    @PostMapping("/supplies")
    ApiResponse<?> supply(@RequestAttribute DemoWorkspace workspace, @Valid @RequestBody SupplyRequestCreateRequest body) {
        return ApiResponse.success(workspace.addSupply(body));
    }

    @PatchMapping("/{type:leaves|supplies}/{id}/cancel")
    ApiResponse<?> cancel(@RequestAttribute DemoWorkspace workspace, @PathVariable String type, @PathVariable long id) {
        return ApiResponse.success(workspace.decide(type, id, RequestStatus.CANCELED, null));
    }

    @PatchMapping("/admin/{type:leaves|supplies}/{id}/approve")
    ApiResponse<?> approve(@RequestAttribute DemoWorkspace workspace, @PathVariable String type, @PathVariable long id) {
        return ApiResponse.success(workspace.decide(type, id, RequestStatus.APPROVED, null));
    }

    @PatchMapping("/admin/{type:leaves|supplies}/{id}/reject")
    ApiResponse<?> reject(@RequestAttribute DemoWorkspace workspace, @PathVariable String type, @PathVariable long id,
                          @Valid @RequestBody RejectRequest body) {
        return ApiResponse.success(workspace.decide(type, id, RequestStatus.REJECTED, body.rejectReason()));
    }
}
