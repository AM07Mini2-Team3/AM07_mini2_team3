package com.workhelper.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record SupplyResponse(
		Long id,
		String itemName,
		int quantity,
		String reason,
		RequestStatus status,
		String rejectReason,
		LocalDateTime createdAt,
		String employeeName,
		String departmentName) {

	public static SupplyResponse from(SupplyRequest request) {
		return new SupplyResponse(
				request.getId(),
				request.getItemName(),
				request.getQuantity(),
				request.getReason(),
				request.getStatus(),
				request.getRejectReason(),
				request.getCreatedAt(),
				null,
				null);
	}

	public static SupplyResponse fromAdminList(SupplyRequest request) {
		return new SupplyResponse(
				request.getId(),
				request.getItemName(),
				request.getQuantity(),
				request.getReason(),
				request.getStatus(),
				request.getRejectReason(),
				request.getCreatedAt(),
				request.getEmployee().getName(),
				request.getEmployee().getDepartment().getName());
	}
}
