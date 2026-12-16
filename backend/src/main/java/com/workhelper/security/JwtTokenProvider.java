package com.workhelper.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private final SecretKey key;
    private final long accessTokenValiditySeconds;

    public JwtTokenProvider(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.access-token-validity-seconds}")
            long accessTokenValiditySeconds
    ) {

        // HS256 서명에 필요한 비밀 키 길이 검증
        if (secret == null || secret.isBlank()
                || secret.getBytes(StandardCharsets.UTF_8).length < 32) {

            throw new IllegalStateException(
                    "JWT 비밀 키는 최소 32바이트 이상이어야 합니다."
            );
        }

        if (accessTokenValiditySeconds <= 0) {
            throw new IllegalStateException(
                    "JWT 유효기간은 0보다 커야 합니다."
            );
        }

        this.key = Keys.hmacShaKeyFor(
                secret.getBytes(StandardCharsets.UTF_8)
        );

        this.accessTokenValiditySeconds = accessTokenValiditySeconds;
    }

    // JWT 발급
    public String generateToken(
            Long employeeId,
            String role,
            long tokenVersion
    ) {

        Instant now = Instant.now();

        return Jwts.builder()
                .subject(employeeId.toString())
                .claim("role", role)
                .claim("tokenVersion", tokenVersion)
                .issuedAt(Date.from(now))
                .expiration(Date.from(
                        now.plusSeconds(accessTokenValiditySeconds)
                ))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    // JWT 서명 및 만료 검증, Claims 추출
    public Claims parseClaims(String token) {

        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // 토큰 유효기간 반환 (초 단위)
    public long getAccessTokenValiditySeconds() {
        return accessTokenValiditySeconds;
    }
}