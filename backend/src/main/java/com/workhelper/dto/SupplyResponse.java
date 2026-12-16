package com.workhelper.dto;

import java.time.LocalDateTime;

import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;

public record SupplyResponse(
		Long id,
		String itemName,
		int quantity,
		String reason,
		RequestStatus status,
		String rejectReason,
		LocalDateTime createdAt,
		String employeeName) {

	public static SupplyResponse from(SupplyRequest request) {
		return new SupplyResponse(
				request.getId(),
				request.getItemName(),
				request.getQuantity(),
				request.getReason(),
				request.getStatus(),
				request.getRejectReason(),
				request.getCreatedAt(),
				request.getEmployee().getName());
	}
}
