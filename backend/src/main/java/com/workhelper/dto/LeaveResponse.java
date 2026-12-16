package com.workhelper.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.RequestStatus;

public record LeaveResponse(
		Long id,
		String type,
		LocalDate startDate,
		LocalDate endDate,
		BigDecimal days,
		String reason,
		RequestStatus status,
		String rejectReason,
		LocalDateTime createdAt,
		String employeeName) {

	public static LeaveResponse from(LeaveRequest request) {
		return new LeaveResponse(
				request.getId(),
				request.getLeaveType().name(),
				request.getStartDate(),
				request.getEndDate(),
				request.getDays(),
				request.getReason(),
				request.getStatus(),
				request.getRejectReason(),
				request.getCreatedAt(),
				request.getEmployee().getName());
	}
}
