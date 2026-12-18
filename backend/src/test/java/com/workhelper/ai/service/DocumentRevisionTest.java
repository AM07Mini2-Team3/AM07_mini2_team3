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
            new DocumentRevisionRepository(jdbc, "public", "vector_store"));
    private final DocumentRevisionController controller =
            new DocumentRevisionController(service);
    private final MockMultipartFile file = new MockMultipartFile("file", "policy.md", "text/markdown",
            "# Policy\n\n## Holiday\nLeave policy for employees.".getBytes(StandardCharsets.UTF_8));

    @Test
    void rejectsStaleRequestUnderLockWithoutDeleting() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md")))
                .thenReturn("new-version");
        var response = controller.upload(file, "regulation", "old-version");
        assertEquals(409, response.getStatusCode().value());
        var order = inOrder(lock, jdbc);
        order.verify(lock).accept("regulation/policy.md");
        order.verify(jdbc).queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"));
        verifyNoInteractions(store);
    }

    @Test
    void lostSuccessResponseCannotReplaySameWrite() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md")))
                .thenReturn("none", "new-version");
        assertEquals(200, controller.upload(file, "regulation", "none").getStatusCode().value());
        assertEquals(409, controller.upload(file, "regulation", "none").getStatusCode().value());
        verify(store, times(1)).delete(any(Filter.Expression.class));
        verify(store, times(1)).add(anyList());
    }

    @Test
    void lookupAndUploadUseSameCategoryAndBasename() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md")))
                .thenReturn("version1");
        var lookup = controller.getRevision(" Regulation ", "dir/policy.md");
        assertEquals(com.workhelper.dto.common.ApiResponse.success(java.util.Map.of("revision", "version1")), lookup.getBody());
        var upload = controller.upload(file, " Regulation ", "version1");
        assertEquals(200, upload.getStatusCode().value());
        verify(jdbc, times(2)).queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md"));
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

    @Test
    void deletesOnlyAfterLockingAndCheckingCurrentRevision() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("welfare"), eq("규정.md")))
                .thenReturn(VERSION, "none");
        var result = controller.delete(" Welfare ", "규정.md", VERSION);
        assertEquals(new DocumentIngestService.DocumentKey("welfare", "규정.md"), result.data());
        var order = inOrder(lock, jdbc, store);
        order.verify(lock).accept("welfare/규정.md");
        order.verify(jdbc).queryForObject(anyString(), eq(String.class), eq("welfare"), eq("규정.md"));
        var filter = new org.springframework.ai.vectorstore.filter.FilterExpressionBuilder();
        order.verify(store).delete(filter.and(filter.eq("collection", "welfare"), filter.eq("source", "규정.md")).build());
        verifyNoMoreInteractions(store);
        assertEquals("none", service.revision("welfare", "규정.md"));
    }

    @Test
    void refusesStaleAndRepeatedDeletes() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md")))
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
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md")))
                .thenReturn(VERSION);
        var error = assertThrows(BusinessException.class,
                () -> controller.delete("regulation", "policy.md", VERSION));
        assertEquals(ErrorCode.DOCUMENT_DELETE_FAILED, error.getErrorCode());
    }

    @Test
    void mapsStoreFailureToDeleteError() {
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("regulation"), eq("policy.md")))
                .thenReturn(VERSION);
        doThrow(new IllegalStateException("test")).when(store).delete(any(Filter.Expression.class));
        var error = assertThrows(BusinessException.class,
                () -> controller.delete("regulation", "policy.md", VERSION));
        assertEquals(ErrorCode.DOCUMENT_DELETE_FAILED, error.getErrorCode());
    }
}
