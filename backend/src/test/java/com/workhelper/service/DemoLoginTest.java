package com.workhelper.service;

import com.workhelper.controller.AuthController;
import com.workhelper.controller.EmployeeController;
import com.workhelper.dto.request.LoginRequest;
import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.entity.RefreshToken;
import com.workhelper.exception.BusinessException;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.RefreshTokenRepository;
import com.workhelper.repository.SignupVerificationRepository;
import com.workhelper.security.JwtAccessDeniedHandler;
import com.workhelper.security.JwtAuthenticationEntryPoint;
import com.workhelper.security.JwtTokenProvider;
import com.workhelper.security.SecurityConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {AuthController.class, EmployeeController.class}, properties = {
        "jwt.secret=test-only-signing-key-not-used-outside-tests",
        "app.signup.hmac-secret=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
        "app.demo-login.enabled=true",
        "app.demo-login.email=employee1@example.com",
        "app.cors.allowed-origin=http://localhost:3000"
})
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class,
        JwtTokenProvider.class, AuthService.class, DemoLoginLimiter.class, LoginAttemptService.class})
class DemoLoginTest {
    static final String URL = "/api/auth/demo-login";
    static final String EMAIL = "employee1@example.com";
    @Autowired MockMvc mvc;
    @Autowired AuthService auth;
    @MockitoBean EmployeeRepository employees;
    @MockitoBean RefreshTokenRepository tokens;
    @MockitoBean SignupVerificationRepository codes;
    @MockitoBean EmployeeService profiles;
    private Employee user;

    @BeforeEach
    void setup() {
        ReflectionTestUtils.setField(auth, "demoEnabled", true);
        ReflectionTestUtils.setField(auth, "demoEmail", EMAIL);
        user = new Employee("Demo", EMAIL, null, null, new Department("Dev", "Demo"));
        user.setRoles("ROLE_EMPLOYEE");
        ReflectionTestUtils.setField(user, "id", 2L);
        when(employees.findByEmailForUpdate(EMAIL)).thenReturn(Optional.of(user));
        when(employees.findById(2L)).thenReturn(Optional.of(user));
    }

    @Test
    void disabledReturns404WithoutDatabaseAccess() throws Exception {
        ReflectionTestUtils.setField(auth, "demoEnabled", false);
        mvc.perform(post(URL)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        verifyNoInteractions(employees, tokens);
    }

    @Test
    void rejectsOtherEmailEvenWhenConfigured() throws Exception {
        ReflectionTestUtils.setField(auth, "demoEmail", "staff@example.org");
        mvc.perform(post(URL)).andExpect(status().isNotFound());
        verifyNoInteractions(tokens);
    }

    @Test
    void rejectsMissingUnregisteredAndAdmin() throws Exception {
        mvc.perform(post(URL)).andExpect(status().isNotFound());
        user.register("test-hash");
        user.setRoles("ROLE_ADMIN,ROLE_EMPLOYEE");
        mvc.perform(post(URL)).andExpect(status().isNotFound());
        when(employees.findByEmailForUpdate(EMAIL)).thenReturn(Optional.empty());
        mvc.perform(post(URL)).andExpect(status().isNotFound());
        verifyNoInteractions(tokens);
    }

    @Test
    void noBodyRequiredAndCannotChooseAdmin() throws Exception {
        user.register("test-hash");
        mvc.perform(post(URL).param("role", "ADMIN").param("email", "admin@example.com"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.employee.email").value(EMAIL))
                .andExpect(jsonPath("$.data.employee.role").value("EMPLOYEE"))
                .andExpect(jsonPath("$.data.refreshToken").isNotEmpty());
        verify(tokens).save(any(RefreshToken.class));
    }

    @Test
    void issuedJwtAllowsSelfButNotAdmin() throws Exception {
        user.register("test-hash");
        String bearer = "Bearer " + auth.demoLogin("client-a").accessToken();
        mvc.perform(get("/api/employees/me").header("Authorization", bearer))
                .andExpect(status().isOk());
        verify(profiles).getMyInfo(2L);
        mvc.perform(get("/api/admin/leaves").header("Authorization", bearer))
                .andExpect(status().isForbidden());
    }

    @Test
    void rotationDoesNotGrantAdminOrSurviveSwitchOff() {
        user.register("test-hash");
        var first = auth.demoLogin("client-b");
        var other = auth.demoLogin("client-c");
        assertNotEquals(first.refreshToken(), other.refreshToken());
        var capture = org.mockito.ArgumentCaptor.forClass(RefreshToken.class);
        verify(tokens, times(2)).save(capture.capture());
        var row = capture.getAllValues().get(0);
        when(tokens.findByTokenHashForUpdate(anyString())).thenAnswer(invocation ->
                invocation.getArgument(0).equals(ReflectionTestUtils.getField(row, "tokenHash"))
                        ? Optional.of(row) : Optional.empty());
        var next = auth.refresh(first.refreshToken());
        assertNotEquals(first.refreshToken(), next.refreshToken());
        assertThrows(BusinessException.class, () -> auth.refresh(first.refreshToken()));
        user.setRoles("ROLE_ADMIN");
        assertThrows(BusinessException.class, () -> auth.refresh(next.refreshToken()));
        user.setRoles("ROLE_EMPLOYEE");
        ReflectionTestUtils.setField(auth, "demoEnabled", false);
        assertThrows(BusinessException.class, () -> auth.refresh(next.refreshToken()));
        auth.logout(next.refreshToken());
        verify(tokens).delete(row);
    }

    private static String legacyKey(String raw) throws Exception {
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(hash);
    }

    private RefreshToken savedRow() {
        var capture = org.mockito.ArgumentCaptor.forClass(RefreshToken.class);
        verify(tokens).save(capture.capture());
        RefreshToken row = capture.getValue();
        when(tokens.findByTokenHashForUpdate(anyString())).thenAnswer(invocation ->
                invocation.getArgument(0).equals(ReflectionTestUtils.getField(row, "tokenHash"))
                        ? Optional.of(row) : Optional.empty());
        return row;
    }

    @Test
    void legacyEmployeeTokenStartingWithDemoUnderscoreStillRotates() throws Exception {
        user.register("test-hash");
        ReflectionTestUtils.setField(auth, "demoEnabled", false);
        String raw = "demo_" + "A".repeat(38);
        var now = LocalDateTime.now();
        var row = new RefreshToken(user, legacyKey(raw), user.getTokenVersion(), now, now.plusDays(1));
        when(tokens.findByTokenHashForUpdate(legacyKey(raw))).thenReturn(Optional.of(row));

        var next = auth.refresh(raw);
        assertTrue(next.refreshToken().matches("[A-Za-z0-9_-]{43}"));
        assertEquals(legacyKey(next.refreshToken()), ReflectionTestUtils.getField(row, "tokenHash"));
    }

    @Test
    void demoFormatAcceptedByRefreshAndLogout() throws Exception {
        user.register("test-hash");
        String raw = auth.demoLogin("format-test").refreshToken();
        var row = savedRow();
        assertTrue(raw.matches("demo[.][A-Za-z0-9_-]{43}"));
        String body = "{\"refreshToken\":\"%s\"}";
        var result = mvc.perform(post("/api/auth/refresh").contentType("application/json")
                        .content(body.formatted(raw)))
                .andExpect(status().isOk()).andReturn();
        String next = com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.data.refreshToken");
        assertTrue(next.matches("demo[.][A-Za-z0-9_-]{43}"));
        mvc.perform(post("/api/auth/logout").contentType("application/json")
                        .content(body.formatted(next)))
                .andExpect(status().isOk());
        verify(tokens).delete(row);
    }

    @Test
    void oldServerCannotFindDemoBeforeOrAfterRotation() throws Exception {
        user.register("test-hash");
        var first = auth.demoLogin("client-d");
        var row = savedRow();
        assertTrue(tokens.findByTokenHashForUpdate(legacyKey(first.refreshToken())).isEmpty());
        var next = auth.refresh(first.refreshToken());
        assertTrue(tokens.findByTokenHashForUpdate(legacyKey(next.refreshToken())).isEmpty());
        String key = (String) ReflectionTestUtils.getField(row, "tokenHash");
        assertTrue(key.matches("demo:[A-Za-z0-9_-]{43}"));
        auth.logout(next.refreshToken());
        verify(tokens).delete(row);
    }

    @Test
    void passwordLoginKeepsLegacyKeyEvenForTheSameEmployee() throws Exception {
        var encoder = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder();
        user.register(encoder.encode("ExamplePass123"));
        when(employees.findByEmailIgnoreCase(EMAIL)).thenReturn(Optional.of(user));
        var result = auth.login(new LoginRequest(EMAIL, "ExamplePass123"), "client-e");
        var row = savedRow();
        assertEquals(legacyKey(result.refreshToken()), ReflectionTestUtils.getField(row, "tokenHash"));
        ReflectionTestUtils.setField(auth, "demoEnabled", false);
        var next = auth.refresh(result.refreshToken());
        assertEquals(legacyKey(next.refreshToken()), ReflectionTestUtils.getField(row, "tokenHash"));
        auth.logout(next.refreshToken());
        verify(tokens).delete(row);
    }

    @Test
    void eleventhRequestIsBlocked() throws Exception {
        user.register("test-hash");
        for (int i = 0; i < 10; i++) {
            mvc.perform(post(URL).with(r -> { r.setRemoteAddr("192.0.2.1"); return r; }))
                    .andExpect(status().isOk());
        }
        mvc.perform(post(URL).with(r -> { r.setRemoteAddr("192.0.2.1"); return r; }))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("LOGIN_BLOCKED"));
    }

    @Test
    void limitExpiresAndIsSeparatePerAddress() {
        var limiter = new DemoLoginLimiter();
        for (int i = 0; i < 10; i++) limiter.check("a", 0);
        assertThrows(BusinessException.class, () -> limiter.check("a", 1));
        limiter.check("b", 1);
        limiter.check("a", TimeUnit.MINUTES.toNanos(1));
    }
}
