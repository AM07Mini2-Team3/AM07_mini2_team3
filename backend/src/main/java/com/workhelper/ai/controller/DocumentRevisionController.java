package com.workhelper.ai.controller;

import com.workhelper.ai.service.DocumentIngestService;
import com.workhelper.dto.common.ApiResponse;
import java.text.Normalizer;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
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
    private final JdbcTemplate jdbc;
    private final String query;

    public DocumentRevisionController(DocumentIngestService ingest,
            @Qualifier("vectorJdbcTemplate") JdbcTemplate jdbc,
            @Value("${spring.ai.vectorstore.pgvector.schema-name:public}") String schema,
            @Value("${spring.ai.vectorstore.pgvector.table-name:vector_store}") String table) {
        this.ingest = ingest;
        this.jdbc = jdbc;
        // Each replacement assigns fresh chunk IDs. Read the same table under the ingest lock.
        this.query = """
                SELECT COALESCE(encode(sha256(convert_to(
                    string_agg(id::text, ',' ORDER BY id), 'UTF8')), 'hex'), 'none')
                FROM %s.%s WHERE metadata->>'collection' = ? AND metadata->>'source' = ?
                """.formatted(identifier(schema), identifier(table));
    }

    private static String identifier(String value) {
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private String revision(String collection, String source) {
        return jdbc.queryForObject(query, String.class, collection,
                Normalizer.normalize(source.trim(), Normalizer.Form.NFC));
    }

    @GetMapping("/revision")
    public ResponseEntity<?> getRevision(@RequestParam("collection") String collection,
            @RequestParam("source") String source) {
        return ResponseEntity.ok().header("Cache-Control", "no-store")
                .body(ApiResponse.success(Map.of("revision", revision(collection, source))));
    }

    @PostMapping("/checked")
    public ResponseEntity<?> upload(@RequestParam("file") MultipartFile file,
            @RequestParam("collection") String collection, @RequestParam("revision") String expected) {
        try {
            return ResponseEntity.ok(ApiResponse.success(ingest.ingestIfCurrent(file, collection,
                    (category, name) -> expected.equals(revision(category, name)))));
        } catch (DocumentIngestService.VersionConflict conflict) {
            return ResponseEntity.status(409).body(ApiResponse.error("DOCUMENT_CHANGED",
                    "등록 중 문서가 변경되어 교체하지 않았습니다. 최신본을 확인하세요."));
        }
    }
}
