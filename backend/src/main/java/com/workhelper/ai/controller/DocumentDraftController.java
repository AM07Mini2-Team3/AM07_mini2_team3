package com.workhelper.ai.controller;

import com.workhelper.ai.service.DocumentDraftService;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.security.CurrentEmployeeId;
import java.util.ArrayDeque;
import java.util.concurrent.TimeUnit;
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
    private final DraftWindow window;

    public DocumentDraftController(DocumentDraftService service,
            @Value("${draft.per-user-per-minute:5}") int perUser,
            @Value("${draft.total-per-minute:20}") int total) {
        this.service = service;
        this.window = new DraftWindow(perUser, total);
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

    // One bounded queue for all draft requests on this instance. No lock during AI calls.
    static final class DraftWindow {
        private record Entry(long user, long time) {}
        private final ArrayDeque<Entry> entries = new ArrayDeque<>();
        private final int perUser;
        private final int total;

        DraftWindow(int perUser, int total) {
            if (perUser < 1 || total < 1) throw new IllegalArgumentException("Invalid draft limits");
            this.perUser = perUser;
            this.total = total;
        }

        synchronized boolean allow(long user) {
            return allowAt(user, System.nanoTime());
        }

        synchronized boolean allowAt(long user, long now) {
            while (!entries.isEmpty() && now - entries.getFirst().time() >= TimeUnit.MINUTES.toNanos(1)) {
                entries.removeFirst();
            }
            if (entries.size() >= total || entries.stream().filter(e -> e.user() == user).count() >= perUser) {
                return false;
            }
            entries.addLast(new Entry(user, now));
            return true;
        }
    }
}
