package com.workhelper.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "refresh_tokens",
        indexes = @Index(
                name = "idx_refresh_employee",
                columnList = "employee_id"
        )
)
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(
            name = "token_hash",
            nullable = false,
            unique = true,
            length = 64
    )
    private String tokenHash;

    @Column(name = "token_version", nullable = false)
    private long tokenVersion;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    protected RefreshToken() {
    }

    public RefreshToken(
            Employee employee,
            String tokenHash,
            long tokenVersion,
            LocalDateTime createdAt,
            LocalDateTime expiresAt
    ) {
        this.employee = employee;
        this.tokenHash = tokenHash;
        this.tokenVersion = tokenVersion;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public Employee getEmployee() {
        return employee;
    }

    public long getTokenVersion() {
        return tokenVersion;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    // 토큰 만료 여부 확인
    public boolean isExpired(LocalDateTime now) {
        return !now.isBefore(expiresAt);
    }

    // 재발급 시 기존 Refresh Token 교체
    public void rotate(String newTokenHash) {
        this.tokenHash = newTokenHash;
    }
}