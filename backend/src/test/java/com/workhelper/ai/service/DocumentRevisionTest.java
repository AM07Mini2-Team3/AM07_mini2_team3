package com.workhelper.ai.service;

import com.workhelper.ai.controller.DocumentRevisionController;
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
            store, TransactionOperations.withoutTransaction(), lock, 500);
    private final DocumentRevisionController controller =
            new DocumentRevisionController(service, jdbc, "public", "vector_store");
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
}
