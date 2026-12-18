package com.workhelper.ai.service;

import com.workhelper.ai.repository.DocumentRevisionRepository;
import com.workhelper.ai.controller.DocumentRevisionController;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.pgvector.autoconfigure.PgVectorStoreProperties;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionOperations;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DocumentRevisionTest {
    private final VectorStore store = mock(VectorStore.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    @SuppressWarnings("unchecked")
    private final Consumer<String> lock = mock(Consumer.class);
    private final DocumentIngestService service = new DocumentIngestService(
            store, TransactionOperations.withoutTransaction(), lock, 500,
            new DocumentRevisionRepository(jdbc, new PgVectorStoreProperties()));
    private final DocumentRevisionController controller =
            new DocumentRevisionController(service);
    private final MockMultipartFile file = new MockMultipartFile("file", "policy.md", "text/markdown",
            "# Policy\n\n## Holiday\nLeave policy for employees.".getBytes(StandardCharsets.UTF_8));

    @Test
    void skipsDeletionTableDdlWhenSchemaIsManagedExternally() {
        var properties = new PgVectorStoreProperties();
        properties.setInitializeSchema(false);
        var repository = new DocumentRevisionRepository(jdbc, properties);
        repository.afterSingletonsInstantiated();
        verifyNoInteractions(jdbc);
    }

    @Test
    void createsDeletionTableInConfiguredSchemaWhenEnabled() {
        var properties = new PgVectorStoreProperties();
        properties.setInitializeSchema(true);
        properties.setSchemaName("rag_test");
        new DocumentRevisionRepository(jdbc, properties).afterSingletonsInstantiated();
        verify(jdbc).execute(contains("CREATE TABLE IF NOT EXISTS \"rag_test\".workhelper_document_deletions"));
    }

    @Test
    void rejectsStaleRequestUnderLockWithoutDeleting() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn("new-version");
        var response = controller.upload(file, "regulation", "old-version");
        assertEquals(409, response.getStatusCode().value());
        var order = inOrder(lock, jdbc);
        order.verify(lock).accept("regulation/policy.md");
        order.verify(jdbc).queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store"));
        verifyNoInteractions(store);
    }

    @Test
    void lostSuccessResponseCannotReplaySameWrite() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn("none", "new-version");
        assertEquals(200, controller.upload(file, "regulation", "none").getStatusCode().value());
        assertEquals(409, controller.upload(file, "regulation", "none").getStatusCode().value());
        verify(store, times(1)).delete(any(Filter.Expression.class));
        verify(store, times(1)).add(anyList());
    }

    @Test
    void lookupAndUploadUseSameCategoryAndBasename() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn("version1");
        var lookup = controller.getRevision(" Regulation ", "dir/policy.md");
        assertEquals(com.workhelper.dto.common.ApiResponse.success(java.util.Map.of("revision", "version1")), lookup.getBody());
        var upload = controller.upload(file, " Regulation ", "version1");
        assertEquals(200, upload.getStatusCode().value());
        verify(jdbc, times(2)).queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store"));
        verify(lock).accept("regulation/policy.md");
    }

    @Test
    void handlesWindowsPathAndCombiningCharacters() {
        String path = "dir\\ " + java.text.Normalizer.normalize("규정.md", java.text.Normalizer.Form.NFD) + " ";
        assertEquals(new DocumentIngestService.DocumentKey("welfare", "규정.md"),
                service.normalizeKey(" WELFARE ", path));
    }

    @Test
    void invalidLookupNeverQueriesDatabase() {
        assertThrows(com.workhelper.exception.BusinessException.class,
                () -> controller.getRevision("unknown", "policy.md"));
        assertThrows(com.workhelper.exception.BusinessException.class,
                () -> controller.getRevision("regulation", "bad.exe"));
        verifyNoInteractions(jdbc);
    }

    private static final String VERSION = "a".repeat(64);
    private static final String DELETED = "deleted:3b272f3a-e146-4fe6-9c89-c7d69ba0bbce";

    @Test
    void legacyUploadChecksBeforeReadingAndAgainUnderLock() throws Exception {
        var upload = spy(file);
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn("none", DELETED);
        var conflict = assertThrows(BusinessException.class, () -> service.ingest(upload, " Regulation "));
        assertEquals(ErrorCode.DOCUMENT_CHANGED, conflict.getErrorCode());
        var order = inOrder(jdbc, upload, lock);
        order.verify(jdbc).queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store"));
        order.verify(upload).getBytes();
        order.verify(lock).accept("regulation/policy.md");
        order.verify(jdbc).queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store"));
        verifyNoInteractions(store);
    }

    @Test
    void legacyUploadCannotRestoreDeletedOrReplaceChangedDocument() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn(DELETED, VERSION, "b".repeat(64));
        assertThrows(DocumentIngestService.VersionConflict.class, () -> service.ingest(file, "regulation"));
        verifyNoInteractions(lock);
        assertThrows(DocumentIngestService.VersionConflict.class, () -> service.ingest(file, "regulation"));
        verify(lock).accept("regulation/policy.md");
        verifyNoInteractions(store);
    }

    @Test
    void failedRevisionLookupNeverFallsBackToUncheckedWrite() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenThrow(new org.springframework.dao.DataAccessResourceFailureException("offline"));
        var failure = assertThrows(BusinessException.class, () -> service.ingest(file, "regulation"));
        assertEquals(ErrorCode.DOCUMENT_INGEST_FAILED, failure.getErrorCode());
        verifyNoInteractions(lock, store);
    }

    @Test
    void legacyUploadStillReplacesUnchangedDocument() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn(VERSION);
        service.ingest(file, "regulation");
        verify(store).delete(any(Filter.Expression.class));
        verify(store).add(anyList());
    }

    @Test
    void deletesOnlyAfterLockingAndCheckingCurrentRevision() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("welfare"), eq("규정.md"), eq("vector_store")))
                .thenReturn(VERSION, DELETED);
        var result = controller.delete(" Welfare ", "규정.md", VERSION);
        assertEquals(new DocumentIngestService.DocumentKey("welfare", "규정.md"), result.data());
        var order = inOrder(lock, jdbc, store);
        order.verify(lock).accept("welfare/규정.md");
        order.verify(jdbc).queryForObject(anyString(), eq(String.class), eq("welfare"), eq("규정.md"), eq("vector_store"));
        var filter = new org.springframework.ai.vectorstore.filter.FilterExpressionBuilder();
        order.verify(store).delete(filter.and(filter.eq("collection", "welfare"), filter.eq("source", "규정.md")).build());
        verifyNoMoreInteractions(store);
        order.verify(jdbc).update(anyString(), eq("vector_store"), eq("welfare"), eq("규정.md"));
        assertEquals(DELETED, service.revision("welfare", "규정.md"));
    }

    @Test
    void staleEmptyVersionCannotRestoreDeletedDocument() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn(DELETED);
        assertEquals(409, controller.upload(file, "regulation", "none").getStatusCode().value());
        assertEquals(409, controller.upload(file, "regulation", "deleted:old").getStatusCode().value());
        assertEquals(ErrorCode.DOCUMENT_NOT_FOUND, assertThrows(BusinessException.class,
                () -> controller.delete("regulation", "policy.md", VERSION)).getErrorCode());
        verifyNoInteractions(store);
        var lookup = controller.getRevision("regulation", "policy.md");
        var response = (com.workhelper.dto.common.ApiResponse<?>) lookup.getBody();
        var state = (java.util.Map<?, ?>) response.data();
        assertEquals(false, state.get("exists"));
        assertEquals(DELETED, state.get("revision"));
        // 구형 화면과 같이 조회 결과의 revision만 보낸다.
        String revision = (String) state.get("revision");
        assertEquals(ErrorCode.DOCUMENT_NOT_FOUND, assertThrows(BusinessException.class,
                () -> controller.delete("regulation", "policy.md", revision)).getErrorCode());
        assertEquals(200, controller.upload(file, "regulation", revision).getStatusCode().value());
        verify(store).add(anyList());
    }

    @Test
    void refusesStaleAndRepeatedDeletes() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn("b".repeat(64), "none");
        for (ErrorCode code : new ErrorCode[]{ErrorCode.DOCUMENT_CHANGED, ErrorCode.DOCUMENT_NOT_FOUND}) {
            var error = assertThrows(BusinessException.class,
                    () -> controller.delete("regulation", "policy.md", VERSION));
            assertEquals(code, error.getErrorCode());
        }
        verifyNoInteractions(store);
    }

    @Test
    void rejectsInvalidDeleteBeforeAcquiringLock() {
        for (String missing : new String[]{null, "", "bad"}) {
            var error = assertThrows(BusinessException.class, () -> controller.delete("welfare", "a.md", missing));
            assertEquals(ErrorCode.INVALID_DOCUMENT, error.getErrorCode());
        }
        assertThrows(BusinessException.class, () -> controller.delete("welfare", "../a.md", VERSION));
        assertThrows(BusinessException.class, () -> controller.delete("other", "a.md", VERSION));
        verifyNoInteractions(lock, jdbc, store);
    }

    @Test
    void doesNotReportSuccessWhenChunksRemain() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn(VERSION);
        var error = assertThrows(BusinessException.class,
                () -> controller.delete("regulation", "policy.md", VERSION));
        assertEquals(ErrorCode.DOCUMENT_DELETE_FAILED, error.getErrorCode());
    }

    @Test
    void mapsStoreFailureToDeleteError() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"), eq("vector_store")))
                .thenReturn(VERSION);
        doThrow(new IllegalStateException("test")).when(store).delete(any(Filter.Expression.class));
        var error = assertThrows(BusinessException.class,
                () -> controller.delete("regulation", "policy.md", VERSION));
        assertEquals(ErrorCode.DOCUMENT_DELETE_FAILED, error.getErrorCode());
    }
}
