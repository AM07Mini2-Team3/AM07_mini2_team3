package com.workhelper.ai.repository;

import com.workhelper.ai.dto.DocumentSummary;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DocumentRevisionRepository {
    private final JdbcTemplate jdbc;
    private final String query;
    private final String listQuery;

    public DocumentRevisionRepository(
            @Qualifier("vectorJdbcTemplate") JdbcTemplate jdbc,
            @Value("${spring.ai.vectorstore.pgvector.schema-name:public}") String schema,
            @Value("${spring.ai.vectorstore.pgvector.table-name:vector_store}") String table) {
        this.jdbc = jdbc;
        String vectorTable = identifier(schema) + "." + identifier(table);
        // 목록과 단건 조회에서 청크 ID를 같은 순서로 해싱한다.
        String revisionSql = """
                COALESCE(encode(sha256(convert_to(
                    string_agg(id::text, ',' ORDER BY id), 'UTF8')), 'hex'), 'none')
                """;
        this.query = """
                SELECT %s FROM %s WHERE metadata->>'collection' = ? AND metadata->>'source' = ?
                """.formatted(revisionSql, vectorTable);
        this.listQuery = """
                SELECT metadata->>'collection' AS collection, metadata->>'source' AS source,
                       count(*) AS chunk_count, %s AS revision
                FROM %s
                WHERE metadata->>'collection' IN ('regulation', 'welfare')
                  AND btrim(metadata->>'source') <> ''
                GROUP BY 1, 2 ORDER BY 1, 2
                """.formatted(revisionSql, vectorTable);
    }

    private static String identifier(String value) {
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    public String revision(String collection, String source) {
        return jdbc.queryForObject(query, String.class, collection, source);
    }

    public List<DocumentSummary> findAll() {
        return jdbc.query(listQuery, (rs, row) -> new DocumentSummary(
                rs.getString("collection"), rs.getString("source"),
                rs.getLong("chunk_count"), rs.getString("revision")));
    }
}
