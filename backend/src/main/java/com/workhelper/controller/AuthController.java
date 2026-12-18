package com.workhelper.controller;

import com.workhelper.dto.common.ApiResponse;
import com.workhelper.dto.request.LoginRequest;
import com.workhelper.dto.request.SignUpRequest;
import com.workhelper.dto.request.TokenRefreshRequest;
import com.workhelper.dto.request.VerificationCodeRequest;
import com.workhelper.dto.response.LoginResponse;
import com.workhelper.dto.response.SignUpResponse;
import com.workhelper.dto.response.VerificationCodeResponse;
import com.workhelper.service.AuthService;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Value("${app.login.trust-railway-edge:false}")
    private boolean trustRailwayEdge;

    // 회원가입 인증 코드 발송
    @PostMapping("/signup/verification-code")
    public ApiResponse<VerificationCodeResponse> sendVerificationCode(
            @Valid @RequestBody VerificationCodeRequest request) {

        VerificationCodeResponse response = authService.sendVerificationCode(request);

        return ApiResponse.success(
                response,
                "입력한 정보가 인사 정보와 일치하면 인증 코드를 보냈습니다.");
    }

    // 회원가입
    @PostMapping("/signup")
    public ApiResponse<SignUpResponse> signup(
            @Valid @RequestBody SignUpRequest request) {

        return ApiResponse.success(
                authService.signup(request));
    }

    @PostMapping("/demo-login")
    public ApiResponse<LoginResponse> demoLogin(HttpServletRequest request) {
        return ApiResponse.success(authService.demoLogin(LoginClientIp.resolve(request, trustRailwayEdge)));
    }

    // 로그인
    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
                
        return ApiResponse.success(
                authService.login(
                        request,
                        LoginClientIp.resolve(httpRequest, trustRailwayEdge)));
    }

    // 토큰 재발급
    @PostMapping("/refresh")
    public ApiResponse<LoginResponse> refresh(
            @Valid @RequestBody TokenRefreshRequest request) {

        return ApiResponse.success(
                authService.refresh(request.refreshToken()));
    }

    // 로그아웃
    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @Valid @RequestBody TokenRefreshRequest request) {

        authService.logout(request.refreshToken());

        return ApiResponse.success(
                null,
                "로그아웃되었습니다.");
    }
}