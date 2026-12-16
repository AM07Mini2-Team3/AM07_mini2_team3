package com.workhelper.service;

import com.workhelper.dto.request.LoginRequest;
import com.workhelper.dto.response.LoginResponse;
import com.workhelper.entity.Employee;
import com.workhelper.entity.RefreshToken;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.RefreshTokenRepository;
import com.workhelper.security.JwtTokenProvider;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final EmployeeRepository employeeRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @Value("${jwt.refresh-token-validity-seconds}")
    private long refreshTokenValiditySeconds;

    // 로그인
    @Transactional
    public LoginResponse login(LoginRequest request) {

        Employee employee = employeeRepository
                .findByEmailIgnoreCase(request.email())
                .orElseThrow(() ->
                        new BusinessException(ErrorCode.LOGIN_FAILED));

        // 계정 등록 여부 및 비밀번호 확인
        if (!employee.isRegistered()
                || !passwordEncoder.matches(
                        request.password(),
                        employee.getPassword()
                )) {
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }

        LocalDateTime now = LocalDateTime.now();

        // Refresh Token 생성
        String refreshToken = generateRefreshToken();

        // Refresh Token 해시 저장
        refreshTokenRepository.save(
                new RefreshToken(
                        employee,
                        sha256(refreshToken),
                        employee.getTokenVersion(),
                        now,
                        now.plusSeconds(refreshTokenValiditySeconds)
                )
        );

        return createLoginResponse(employee, refreshToken);
    }

    // 토큰 재발급
    @Transactional
    public LoginResponse refresh(String refreshToken) {

        RefreshToken savedToken = refreshTokenRepository
                .findByTokenHashForUpdate(sha256(refreshToken))
                .orElseThrow(() ->
                        new BusinessException(ErrorCode.UNAUTHORIZED));

        Employee employee = savedToken.getEmployee();

        // 만료 여부, 계정 등록 여부, 토큰 버전 확인
        if (savedToken.isExpired(LocalDateTime.now())
                || !employee.isRegistered()
                || savedToken.getTokenVersion()
                        != employee.getTokenVersion()) {

            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        // 새로운 Refresh Token 발급
        String newRefreshToken = generateRefreshToken();

        // 기존 Refresh Token 교체
        savedToken.rotate(sha256(newRefreshToken));

        return createLoginResponse(employee, newRefreshToken);
    }

    // 로그아웃
    @Transactional
    public void logout(String refreshToken) {

        refreshTokenRepository
                .findByTokenHashForUpdate(sha256(refreshToken))
                .ifPresent(refreshTokenRepository::delete);
    }

    // 로그인 응답 생성
    private LoginResponse createLoginResponse(
            Employee employee,
            String refreshToken
    ) {

        String role = employee.getAuthenticationRole();

        String accessToken = jwtTokenProvider.generateToken(
                employee.getId(),
                role,
                employee.getTokenVersion()
        );

        LoginResponse.EmployeeInfo employeeInfo =
                new LoginResponse.EmployeeInfo(
                        employee.getId(),
                        employee.getEmail(),
                        employee.getName(),
                        role,
                        employee.getDepartment().getName()
                );

        return new LoginResponse(
                accessToken,
                refreshToken,
                "Bearer",
                jwtTokenProvider.getAccessTokenValiditySeconds(),
                employeeInfo
        );
    }

    // Refresh Token 생성
    private String generateRefreshToken() {

        byte[] bytes = new byte[32];

        RANDOM.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    // SHA-256 해시 생성
    private String sha256(String value) {

        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    value.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(
                    "SHA-256 해시 생성에 실패했습니다.",
                    e
            );
        }
    }
}