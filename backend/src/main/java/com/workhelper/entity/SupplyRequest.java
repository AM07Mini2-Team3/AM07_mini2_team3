package com.workhelper.entity;

import java.time.LocalDateTime;
import java.util.Objects;

import org.hibernate.annotations.ColumnDefault;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

import jakarta.persistence.Column;
import jakarta.persistence.CheckConstraint;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 직원의 비품 신청 내용과 승인 상태를 저장합니다. */
@Entity
@Table(name = "supply_request", indexes = {
		@Index(name = "idx_supply_request_employee_status", columnList = "employee_id, status")
}, check = @CheckConstraint(name = "ck_supply_request_quantity", constraint = "quantity between 1 and 10"))
public class SupplyRequest {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id; // 비품 신청 ID

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "employee_id", nullable = false)
	private Employee employee; // 신청한 직원

	@NotBlank
	@Size(max = 50)
	@Column(name = "item_name", nullable = false, length = 50)
	private String itemName; // 신청 품목명

	@Min(1)
	@Max(10)
	@Column(nullable = false)
	private int quantity; // 신청 수량 (1~10)

	@Size(max = 200)
	@Column(length = 200)
	private String reason; // 신청 사유

	@NotNull
	@Enumerated(EnumType.STRING)
	@ColumnDefault("'PENDING'")
	@Column(nullable = false, length = 20)
	private RequestStatus status = RequestStatus.PENDING; // 신청 처리 상태

	@Size(max = 200)
	@Column(name = "reject_reason", length = 200)
	private String rejectReason; // 반려 사유

	@NotNull
	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt; // 신청 시각

	protected SupplyRequest() {
	}

	public SupplyRequest(Employee employee, String itemName, int quantity, String reason) {
		this.employee = Objects.requireNonNull(employee, "employee must not be null");
		if (itemName == null || itemName.isBlank() || itemName.length() > 50) {
			throw new IllegalArgumentException("Item name must contain 1 to 50 characters");
		}
		if (quantity < 1 || quantity > 10) {
			throw new IllegalArgumentException("Quantity must be between 1 and 10");
		}
		if (reason != null && reason.length() > 200) {
			throw new IllegalArgumentException("Reason must not exceed 200 characters");
		}
		this.itemName = itemName;
		this.quantity = quantity;
		this.reason = reason;
	}

	@PrePersist
	protected void onCreate() {
		if (createdAt == null) {
			createdAt = LocalDateTime.now();
		}
	}

	public Long getId() {
		return id;
	}

	public Employee getEmployee() {
		return employee;
	}

	public String getItemName() {
		return itemName;
	}

	public int getQuantity() {
		return quantity;
	}

	public String getReason() {
		return reason;
	}

	public RequestStatus getStatus() {
		return status;
	}

	public String getRejectReason() {
		return rejectReason;
	}

	public LocalDateTime getCreatedAt() {
		return createdAt;
	}

	public void approve() {
		requirePending();
		status = RequestStatus.APPROVED;
		rejectReason = null;
	}

	public void reject(String reason) {
		requirePending();
		if (reason == null || reason.isBlank() || reason.length() > 200) {
			throw new IllegalArgumentException("Rejection reason must contain 1 to 200 characters");
		}
		status = RequestStatus.REJECTED;
		rejectReason = reason;
	}

	public void cancel() {
		requirePending();
		status = RequestStatus.CANCELED;
		rejectReason = null;
	}

	private void requirePending() {
		if (status != RequestStatus.PENDING) {
			throw new BusinessException(ErrorCode.INVALID_STATUS);
		}
	}
}
