package com.workhelper.entity;

import java.time.LocalDateTime;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 직원별 계정 등록 초대 코드의 해시와 사용·만료 시각을 저장합니다. */
@Entity
@Table(name = "account_invites")
public class AccountInvite {

	@Id
	@Column(name = "employee_id")
	private Long employeeId; // 초대받은 직원 ID (기본 키 및 외래 키)

	@NotNull
	@MapsId
	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "employee_id", nullable = false)
	private Employee employee; // 초대받은 직원

	@NotBlank
	@Size(max = 64)
	@Column(name = "code_hash", nullable = false, length = 64)
	private String codeHash; // 일회용 초대 코드의 SHA-256 해시

	@NotNull
	@Column(name = "expires_at", nullable = false)
	private LocalDateTime expiresAt; // 초대 코드 만료 시각

	@Column(name = "used_at")
	private LocalDateTime usedAt; // 초대 코드 사용 시각

	protected AccountInvite() {
	}

	public AccountInvite(Employee employee, String codeHash, LocalDateTime expiresAt) {
		this.employee = Objects.requireNonNull(employee, "employee must not be null");
		setCodeHash(codeHash);
		this.expiresAt = Objects.requireNonNull(expiresAt, "expiresAt must not be null");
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

	public LocalDateTime getExpiresAt() {
		return expiresAt;
	}

	public LocalDateTime getUsedAt() {
		return usedAt;
	}

	public boolean isUsableAt(LocalDateTime now) {
		Objects.requireNonNull(now, "now must not be null");
		return usedAt == null && now.isBefore(expiresAt);
	}

	public void rotate(String newCodeHash, LocalDateTime newExpiresAt) {
		setCodeHash(newCodeHash);
		expiresAt = Objects.requireNonNull(newExpiresAt, "newExpiresAt must not be null");
		usedAt = null;
	}

	public void markUsed(LocalDateTime now) {
		if (!isUsableAt(now)) {
			throw new IllegalStateException("Invite is already used or expired");
		}
		usedAt = now;
	}

	private void setCodeHash(String codeHash) {
		if (codeHash == null || codeHash.isBlank() || codeHash.length() > 64) {
			throw new IllegalArgumentException("Code hash must contain 1 to 64 characters");
		}
		this.codeHash = codeHash;
	}
}
