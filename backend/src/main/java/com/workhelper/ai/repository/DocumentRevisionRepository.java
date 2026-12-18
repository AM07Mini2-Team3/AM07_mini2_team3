package com.workhelper.ai.repository;

import com.workhelper.ai.dto.DocumentSummary;
import java.util.List;
import org.springframework.ai.vectorstore.pgvector.autoconfigure.PgVectorStoreProperties;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DocumentRevisionRepository implements SmartInitializingSingleton {
    private final boolean initializeSchema;
    private final String storeName;
    private final String deletions;
    private final JdbcTemplate jdbc;
    private final String query;
    private final String listQuery;

    public DocumentRevisionRepository(
            @Qualifier("vectorJdbcTemplate") JdbcTemplate jdbc,
            PgVectorStoreProperties properties) {
        this.initializeSchema = properties.isInitializeSchema();
        String schema = properties.getSchemaName();
        String table = properties.getTableName();
        this.jdbc = jdbc;
        this.storeName = table;
        this.deletions = identifier(schema) + ".workhelper_document_deletions";
        String vectorTable = identifier(schema) + "." + identifier(table);
        // 목록과 단건 조회에서 청크 ID를 같은 순서로 해싱한다.
        String revisionSql = """
                encode(sha256(convert_to(
                    string_agg(id::text, ',' ORDER BY id), 'UTF8')), 'hex')
                """;
        this.query = """
                WITH doc AS (SELECT ?::text AS category, ?::text AS filename, ?::text AS store)
                SELECT COALESCE(
                    (SELECT %s FROM %s, doc
                     WHERE metadata->>'collection' = doc.category AND metadata->>'source' = doc.filename),
                    (SELECT 'deleted:' || d.version_id::text FROM %s d, doc
                     WHERE d.store_name = doc.store AND d.collection = doc.category AND d.source = doc.filename),
                    'none')
                """.formatted(revisionSql, vectorTable, deletions);
        this.listQuery = """
                SELECT metadata->>'collection' AS collection, metadata->>'source' AS source,
                       count(*) AS chunk_count, %s AS revision
                FROM %s
                WHERE metadata->>'collection' IN ('regulation', 'welfare')
                  AND btrim(metadata->>'source') <> ''
                GROUP BY 1, 2 ORDER BY 1, 2
                """.formatted(revisionSql, vectorTable);
    }

    // Spring AI가 벡터 스키마를 준비한 뒤 같은 PostgreSQL에 삭제 버전만 보관한다.
    @Override
    public void afterSingletonsInstantiated() {
        // 스키마를 별도 계정으로 관리하는 환경에서는 앱이 DDL을 실행하지 않는다.
        if (!initializeSchema) {
            return;
        }
        jdbc.execute("""
                CREATE TABLE IF NOT EXISTS %s (
                    store_name text NOT NULL, collection text NOT NULL, source text NOT NULL,
                    version_id uuid NOT NULL,
                    PRIMARY KEY (store_name, collection, source)
                )
                """.formatted(deletions));
    }

    public void markDeleted(String collection, String source) {
        jdbc.update("""
                INSERT INTO %s (store_name, collection, source, version_id)
                VALUES (?, ?, ?, gen_random_uuid())
                ON CONFLICT (store_name, collection, source)
                DO UPDATE SET version_id = EXCLUDED.version_id
                """.formatted(deletions), storeName, collection, source);
    }

    private static String identifier(String value) {
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    public String revision(String collection, String source) {
        return jdbc.queryForObject(query, String.class, collection, source, storeName);
    }

    public List<DocumentSummary> findAll() {
        return jdbc.query(listQuery, (rs, row) -> new DocumentSummary(
                rs.getString("collection"), rs.getString("source"),
                rs.getLong("chunk_count"), rs.getString("revision")));
    }
}
