package com.workhelper.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import org.hibernate.annotations.ColumnDefault;

import java.time.LocalDateTime;

@Entity
@Table(name = "signup_verifications")
public class SignupVerification {

    @Id
    @Column(name = "employee_id")
    private Long employeeId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    @ColumnDefault("0")
    @Column(name = "attempt_count", nullable = false)
    private int attemptCount;

    @Column(name = "sent_at", nullable = false)
    private LocalDateTime sentAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "used_at")
    private LocalDateTime usedAt;

    protected SignupVerification() {
    }

    public SignupVerification(
            Employee employee,
            String codeHash,
            LocalDateTime sentAt,
            LocalDateTime expiresAt
    ) {
        this.employee = employee;
        reissue(codeHash, sentAt, expiresAt);
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    public Employee getEmployee() {
        return employee;
    }

    public String getCodeHash() {
        return codeHash;
    }

    public int getAttemptCount() {
        return attemptCount;
    }

    public LocalDateTime getSentAt() {
        return sentAt;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public LocalDateTime getUsedAt() {
        return usedAt;
    }

    // 인증 코드 재발송 가능 여부
    public boolean canResendAt(
            LocalDateTime now,
            long resendSeconds
    ) {
        return !now.isBefore(sentAt.plusSeconds(resendSeconds));
    }

    // 인증 코드 사용 가능 여부
    public boolean isUsableAt(
            LocalDateTime now,
            int maxAttempts
    ) {
        return usedAt == null
                && now.isBefore(expiresAt)
                && attemptCount < maxAttempts;
    }

    // 인증 코드 재발급
    public void reissue(
            String codeHash,
            LocalDateTime sentAt,
            LocalDateTime expiresAt
    ) {
        this.codeHash = codeHash;
        this.sentAt = sentAt;
        this.expiresAt = expiresAt;
        this.attemptCount = 0;
        this.usedAt = null;
    }

    // 인증 실패 횟수 증가
    public void recordFailure() {
        attemptCount++;
    }

    // 인증 코드 사용 처리
    public void markUsed(LocalDateTime now) {
        this.usedAt = now;
    }
}