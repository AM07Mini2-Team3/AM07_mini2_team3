package com.workhelper.service;

import com.workhelper.controller.AdminDemoController;
import com.workhelper.controller.DemoWorkspaceController;
import com.workhelper.ai.controller.DemoAiController;
import com.workhelper.ai.service.DocumentDraftService;
import org.springframework.ai.chat.model.ChatModel;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.security.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Clock;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers={AdminDemoController.class, DemoWorkspaceController.class, DemoAiController.class}, properties={"app.admin-demo.enabled=true",
        "jwt.secret=demo-unit-test-only-secret-do-not-use-in-production"})
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class,
        AdminDemoService.class, DemoLoginLimiter.class, JwtTokenProvider.class})
class AdminDemoTest {
    @Autowired MockMvc mvc;
    @Autowired AdminDemoService demo;
    @MockitoBean EmployeeRepository employees;

    @MockitoBean DocumentDraftService drafts;
    @MockitoBean ChatModel model;

    private static final String ROOT = "/api/admin-demo";
    private String login() {
        return "Demo " + demo.login("test").accessToken();
    }

    @Test void homeLoadsPendingAndRecentRequests() throws Exception {
        String auth = login();
        for (String type : new String[]{"leaves", "supplies"}) {
            for (String query : new String[]{"?status=PENDING&page=0&size=50", "?page=0&size=20"}) {
                mvc.perform(get(ROOT + "/" + type + "/me" + query).header("Authorization", auth))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.data.totalElements").value(0));
            }
        }
    }

    @Test void homepageAndSessionBoundary() throws Exception {
        mvc.perform(post("/api/auth/admin-demo-login")).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employee.role").value("ADMIN"))
                .andExpect(jsonPath("$.data.employee.email").value("portfolio-admin@example.com"))
                .andExpect(jsonPath("$.data.refreshToken").doesNotExist());
        String auth = login();
        mvc.perform(get(ROOT + "/employees/me").header("Authorization", auth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.remainingLeave").value(15));
        mvc.perform(get(ROOT + "/admin/documents")).andExpect(status().isUnauthorized());
        mvc.perform(get(ROOT + "/admin/documents").header("Authorization", auth)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(3));
        mvc.perform(post(ROOT + "/logout").header("Authorization", auth)).andExpect(status().isOk());
        mvc.perform(get(ROOT + "/employees/me").header("Authorization", auth)).andExpect(status().isUnauthorized());
        verifyNoInteractions(employees);
    }

    @Test void separateWorkspacesAndReset() throws Exception {
        String a = login(), b = login();
        mvc.perform(patch(ROOT + "/admin/leaves/1/approve").header("Authorization", a))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("APPROVED"));
        mvc.perform(patch(ROOT + "/admin/leaves/1/approve").header("Authorization", a))
                .andExpect(status().isConflict());
        mvc.perform(patch(ROOT + "/admin/supplies/2/reject").header("Authorization", a)
                .contentType("application/json").content("""
                {"rejectReason":"수량 확인"}
                """)).andExpect(status().isOk()).andExpect(jsonPath("$.data.rejectReason").value("수량 확인"));
        mvc.perform(get(ROOT + "/admin/leaves").header("Authorization", b))
                .andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(get(ROOT + "/admin/leaves").header("Authorization", a))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(post(ROOT + "/reset").header("Authorization", a)).andExpect(status().isOk());
        mvc.perform(get(ROOT + "/admin/leaves").header("Authorization", a))
                .andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(patch(ROOT + "/admin/leaves/1/approve").header("Authorization", a))
                .andExpect(status().isNotFound());
    }

    @Test void noticeCrudAndMyRequests() throws Exception {
        String a = login();
        String notice = """
                {"title":"안내","content":"회의실","pinned":true}
                """;
        mvc.perform(post(ROOT + "/notices").header("Authorization", a).contentType("application/json").content(notice))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.id").value(5));
        mvc.perform(put(ROOT + "/notices/5").header("Authorization", a).contentType("application/json")
                .content(notice.replace("회의실","변경"))).andExpect(jsonPath("$.data.content").value("변경"));
        mvc.perform(delete(ROOT + "/notices/5").header("Authorization", a)).andExpect(status().isOk());
        mvc.perform(get(ROOT + "/notices/5").header("Authorization", a)).andExpect(status().isNotFound());
        mvc.perform(post(ROOT + "/supplies").header("Authorization", a).contentType("application/json").content("""
                {"itemName":"USB","quantity":2}
                """)).andExpect(status().isOk());
        mvc.perform(get(ROOT + "/supplies/me").header("Authorization", a)).andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(patch(ROOT + "/supplies/6/cancel").header("Authorization", a)).andExpect(status().isOk());
        var day = java.time.LocalDate.now().plusDays(1);
        mvc.perform(post(ROOT + "/leaves").header("Authorization", a).contentType("application/json").content("""
                {"type":"HALF","startDate":"%s","endDate":"%s"}
                """.formatted(day,day))).andExpect(status().isOk());
        mvc.perform(get(ROOT + "/leaves/7").header("Authorization", a)).andExpect(status().isOk());
        mvc.perform(patch(ROOT + "/admin/leaves/7/approve").header("Authorization", a)).andExpect(status().isOk());
        mvc.perform(get(ROOT + "/employees/me").header("Authorization", a))
                .andExpect(jsonPath("$.data.remainingLeave").value(14.5));
        verifyNoInteractions(employees);
    }

    @Test void disabledExpiredAndSharedQuota() {
        var limiter = new DemoLoginLimiter();
        var off = new AdminDemoService(limiter, false);
        assertEquals(ErrorCode.NOT_FOUND, assertThrows(BusinessException.class, () -> off.login("ip")).getErrorCode());
        var clock = Clock.fixed(java.time.Instant.now(), java.time.ZoneOffset.UTC);
        var testClock = mock(Clock.class);
        when(testClock.instant()).thenReturn(clock.instant());
        when(testClock.millis()).thenReturn(clock.millis());
        var on = new AdminDemoService(limiter, true, testClock);
        for (int i = 0; i < 9; i++) limiter.check("ip");
        String auth = "Demo " + on.login("ip").accessToken();
        assertNotNull(on.workspace(auth));
        assertEquals(ErrorCode.LOGIN_BLOCKED, assertThrows(BusinessException.class, () -> on.login("ip")).getErrorCode());
        when(testClock.millis()).thenReturn(clock.millis()+900000L);
        assertEquals(ErrorCode.UNAUTHORIZED, assertThrows(BusinessException.class, () -> on.workspace(auth)).getErrorCode());
    }

    @Test void invalidDraftDoesNotSpendSharedBudget() throws Exception {
        String first = login();
        String second = login();
        for (String invalid : java.util.List.of("{}", "{\"type\":\"UNKNOWN\",\"notes\":\"x\"}",
                "{\"type\":\"REPORT\",\"notes\":\"  \"}",
                "{\"type\":\"REPORT\",\"notes\":\"" + "a".repeat(3001) + "\"}")) {
            mvc.perform(post(ROOT + "/documents/draft").header("Authorization", first)
                    .contentType("application/json").content(invalid)).andExpect(status().isBadRequest());
        }
        verifyNoInteractions(drafts, model);
        when(drafts.generate("REPORT", "test")).thenReturn("draft");
        for (int i = 0; i < 5; i++) {
            mvc.perform(post(ROOT + "/documents/draft").header("Authorization", second)
                    .contentType("application/json").content("{\"type\":\"REPORT\",\"notes\":\"test\"}"))
                    .andExpect(status().isOk());
        }
        mvc.perform(post(ROOT + "/chat").header("Authorization", first)
                .contentType("application/json").content("{\"question\":\"test\"}"))
                .andExpect(status().isTooManyRequests()).andExpect(header().string("Retry-After", "60"));
        verify(drafts, times(5)).generate("REPORT", "test");
        verifyNoInteractions(model);
    }

    @Test void diagnosticsExcludeRawModelMessages() {
        var error = new IllegalStateException("private question", new RuntimeException("HTTP 429 rate_limit_exceeded secret"));
        String safe = com.workhelper.ai.service.AiFailureLog.describe(error);
        assertTrue(safe.contains("rate_limit_exceeded"));
        assertTrue(safe.contains("IllegalStateException"));
        assertFalse(safe.contains("private question"));
        assertFalse(safe.contains("secret"));
    }

    @Test void noProductionAuthority() throws Exception {
        String a = login();
        for (String auth : java.util.List.of(a, a.replace("Demo ", "Bearer "))) {
            mvc.perform(post("/api/admin/documents").header("Authorization", auth)).andExpect(status().isUnauthorized());
            mvc.perform(post("/api/notices").header("Authorization", auth)).andExpect(status().isUnauthorized());
            mvc.perform(get("/api/admin/documents").header("Authorization", auth)).andExpect(status().isUnauthorized());
        }
        mvc.perform(get(ROOT + "/notices").header("Authorization", a + "bad")).andExpect(status().isUnauthorized());
        mvc.perform(post(ROOT + "/documents/draft").header("Authorization", "Demo invalid")
                .contentType("application/json").content("{}")).andExpect(status().isUnauthorized());
        verifyNoInteractions(employees, drafts, model);
    }
}
