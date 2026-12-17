package com.workhelper.ai.controller;

import com.workhelper.ai.service.DocumentDraftService;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DocumentGuardTest {
    @Test
    void limitsEachEmployeeAndAllDraftsUntilExpiry() {
        var window = new DocumentDraftController.DraftWindow(1, 2);
        assertTrue(window.allowAt(1, 0));
        assertFalse(window.allowAt(1, 1));
        assertTrue(window.allowAt(2, 2));
        assertFalse(window.allowAt(3, 3));
        assertTrue(window.allowAt(1, TimeUnit.MINUTES.toNanos(1)));
    }

    @Test
    void concurrentRequestsCannotExceedBudget() {
        var window = new DocumentDraftController.DraftWindow(5, 20);
        assertEquals(5, IntStream.range(0, 100).parallel().filter(i -> window.allow(1)).count());
    }

    @Test
    void returns429BeforeAnotherModelCall() {
        var writer = mock(DocumentDraftService.class);
        var controller = new DocumentDraftController(writer, 1, 2);
        var request = new DocumentDraftController.DraftRequest("REPORT", "메모");
        controller.draft(7L, request);
        var response = controller.draft(7L, request);
        assertEquals(429, response.getStatusCode().value());
        assertEquals("60", response.getHeaders().getFirst("Retry-After"));
        verify(writer, times(1)).generate("REPORT", "메모");
    }
}
