package com.workhelper.controller;

import com.workhelper.dto.common.ApiResponse;
import com.workhelper.service.AdminDemoService;
import jakarta.servlet.http.HttpServletRequest;
import com.workhelper.dto.response.LoginResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class AdminDemoController {
    private final AdminDemoService demo;

    @Value("${app.login.trust-railway-edge:false}")
    private boolean trustRailwayEdge;

    @PostMapping("/api/auth/admin-demo-login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(HttpServletRequest request) {
        var result = demo.login(LoginClientIp.resolve(request, trustRailwayEdge));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(result));
    }
}
