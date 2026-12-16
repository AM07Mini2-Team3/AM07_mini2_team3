package com.workhelper.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Objects;

import org.hibernate.annotations.ColumnDefault;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

import jakarta.persistence.Column;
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
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 직원의 휴가 신청 내용과 승인 상태를 저장합니다. */
@Entity
@Table(name = "leave_request", indexes = {
		@Index(name = "idx_leave_request_employee_status", columnList = "employee_id, status")
})
public class LeaveRequest {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id; // 휴가 신청 ID

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "employee_id", nullable = false)
	private Employee employee; // 신청한 직원

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(name = "type", nullable = false, length = 20)
	private LeaveType leaveType; // 휴가 유형

	@NotNull
	@Column(name = "start_date", nullable = false)
	private LocalDate startDate; // 휴가 시작일

	@NotNull
	@Column(name = "end_date", nullable = false)
	private LocalDate endDate; // 휴가 종료일

	@NotNull
	@DecimalMin(value = "0.0")
	@Digits(integer = 3, fraction = 1)
	@Column(nullable = false, precision = 4, scale = 1)
	private BigDecimal days; // 차감할 휴가 일수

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

	protected LeaveRequest() {
	}

	public LeaveRequest(
			Employee employee,
			LeaveType leaveType,
			LocalDate startDate,
			LocalDate endDate,
			BigDecimal days,
			String reason) {
		this.employee = Objects.requireNonNull(employee, "employee must not be null");
		this.leaveType = Objects.requireNonNull(leaveType, "leaveType must not be null");
		this.startDate = Objects.requireNonNull(startDate, "startDate must not be null");
		this.endDate = Objects.requireNonNull(endDate, "endDate must not be null");
		if (endDate.isBefore(startDate)) {
			throw new IllegalArgumentException("End date must not be before start date");
		}
		if (days == null || days.signum() < 0) {
			throw new IllegalArgumentException("Leave days must not be negative");
		}
		if (reason != null && reason.length() > 200) {
			throw new IllegalArgumentException("Reason must not exceed 200 characters");
		}
		this.days = days;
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

	public LeaveType getLeaveType() {
		return leaveType;
	}

	public LocalDate getStartDate() {
		return startDate;
	}

	public LocalDate getEndDate() {
		return endDate;
	}

	public BigDecimal getDays() {
		return days;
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
