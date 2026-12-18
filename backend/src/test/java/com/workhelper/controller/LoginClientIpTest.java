package com.workhelper.controller;

import com.workhelper.dto.request.LoginRequest;
import com.workhelper.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class LoginClientIpTest {
    private final MockHttpServletRequest request = new MockHttpServletRequest();

    @Test
    void ignoresHeadersByDefault() {
        request.addHeader("X-Real-IP", "192.0.2.1");
        request.addHeader("X-Forwarded-For", "192.0.2.2");
        assertEquals(request.getRemoteAddr(), LoginClientIp.resolve(request, false));
    }

    @Test
    void usesSameRuleForBothLoginPaths() {
        var service = mock(AuthService.class);
        var controller = new AuthController(service);
        ReflectionTestUtils.setField(controller, "trustRailwayEdge", true);
        var form = new LoginRequest("employee1@example.com", "test-only");
        request.addHeader("X-Real-IP", "192.0.2.1");
        request.addHeader("X-Forwarded-For", "192.0.2.2");
        controller.login(form, request);
        controller.demoLogin(request);
        verify(service).login(form, "192.0.2.1");
        verify(service).demoLogin("192.0.2.1");
    }

    @Test
    void separatesClientsBehindOneProxy() {
        request.addHeader("X-Real-IP", "192.0.2.1");
        assertEquals("192.0.2.1", LoginClientIp.resolve(request, true));
        request.removeHeader("X-Real-IP");
        request.addHeader("X-Real-IP", "192.0.2.2");
        assertEquals("192.0.2.2", LoginClientIp.resolve(request, true));
    }

    @Test
    void normalizesIpv6() {
        request.addHeader("X-Real-IP", "2001:db8::1");
        assertEquals("2001:db8:0:0:0:0:0:1", LoginClientIp.resolve(request, true));
    }

    @Test
    void fallsBackOnMissingInvalidOrDuplicateValues() {
        String peer = request.getRemoteAddr();
        request.addHeader("X-Forwarded-For", "192.0.2.3");
        assertEquals(peer, LoginClientIp.resolve(request, true));
        for (String invalid : new String[]{"", "localhost", "999.2.3.4", "192.0.2.1:22", "192.0.2.1, 192.0.2.2"}) {
            request.addHeader("X-Real-IP", invalid);
            assertEquals(peer, LoginClientIp.resolve(request, true));
            request.removeHeader("X-Real-IP");
        }
        request.addHeader("X-Real-IP", "192.0.2.1");
        request.addHeader("X-Real-IP", "192.0.2.2");
        assertEquals(peer, LoginClientIp.resolve(request, true));
    }
}
