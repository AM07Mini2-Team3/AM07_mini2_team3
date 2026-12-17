package com.workhelper.security;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.jsonwebtoken.MalformedJwtException;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.workhelper.controller.DepartmentController;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.service.DepartmentService;

@WebMvcTest(DepartmentController.class)
@Import({
        SecurityConfig.class,
        JwtAuthenticationEntryPoint.class,
        JwtAccessDeniedHandler.class
})
class SecurityAuthorizationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DepartmentService departmentService;

    @MockitoBean
    private JwtTokenProvider jwtTokenProvider;

    @MockitoBean
    private EmployeeRepository employeeRepository;

    // 인증되지 않은 API 요청이 공통 401 응답으로 거부되는지 검증합니다.
    @Test
    void requiresAuthenticationForApiRequests() throws Exception {
        mockMvc.perform(get("/api/departments"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    // 잘못된 Bearer 토큰이 공통 401 응답으로 거부되는지 검증합니다.
    @Test
    void rejectsMalformedBearerTokenWithUnauthorizedResponse() throws Exception {
        when(jwtTokenProvider.parseClaims("invalid-token"))
                .thenThrow(new MalformedJwtException("invalid token"));

        mockMvc.perform(get("/api/departments")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    // 일반 직원의 관리자 API 요청이 공통 403 응답으로 거부되는지 검증합니다.
    @Test
    void deniesEmployeeAccessToAdminApi() throws Exception {
        mockMvc.perform(get("/api/admin/leaves")
                        .with(org.springframework.security.test.web.servlet.request
                                .SecurityMockMvcRequestPostProcessors.user("employee")
                                .roles("EMPLOYEE")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
    }
}
