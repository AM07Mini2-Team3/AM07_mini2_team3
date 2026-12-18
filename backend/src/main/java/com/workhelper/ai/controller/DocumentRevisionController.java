package com.workhelper.ai.controller;

import com.workhelper.ai.dto.DocumentSummary;
import com.workhelper.ai.service.DocumentIngestService;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.exception.ErrorCode;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/documents")
public class DocumentRevisionController {
    private final DocumentIngestService ingest;

    public DocumentRevisionController(DocumentIngestService ingest) {
        this.ingest = ingest;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<DocumentSummary>>> list() {
        return ResponseEntity.ok().header("Cache-Control", "no-store")
                .body(ApiResponse.success(ingest.listDocuments()));
    }

    @DeleteMapping
    public ApiResponse<DocumentIngestService.DocumentKey> delete(
            @RequestParam("collection") String collection, @RequestParam("source") String source,
            @RequestParam("revision") String revision) {
        return ApiResponse.success(ingest.deleteDocument(collection, source, revision));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ApiResponse<Void>> missingParameter(MissingServletRequestParameterException ex) {
        ErrorCode code = ErrorCode.INVALID_DOCUMENT;
        return ResponseEntity.badRequest().body(ApiResponse.error(code.name(), code.getMessage()));
    }

    @GetMapping("/revision")
    public ResponseEntity<?> getRevision(@RequestParam("collection") String collection,
            @RequestParam("source") String source) {
        String revision = ingest.revision(collection, source);
        // 기존 화면은 none으로 미등록을 표시한다. 재등록은 마지막 삭제 이후에 읽은 버전만 허용한다.
        var state = DocumentIngestService.isDeletedRevision(revision)
                ? Map.of("revision", "none", "writeRevision", revision)
                : Map.of("revision", revision);
        return ResponseEntity.ok().header("Cache-Control", "no-store").body(ApiResponse.success(state));
    }

    @PostMapping("/checked")
    public ResponseEntity<?> upload(@RequestParam("file") MultipartFile file,
            @RequestParam("collection") String collection, @RequestParam("revision") String expected) {
        try {
            return ResponseEntity.ok(ApiResponse.success(ingest.ingestIfCurrent(file, collection, expected)));
        } catch (DocumentIngestService.VersionConflict conflict) {
            return ResponseEntity.status(409).body(ApiResponse.error("DOCUMENT_CHANGED",
                    "등록 중 문서가 변경되어 교체하지 않았습니다. 최신본을 확인하세요."));
        }
    }
}
