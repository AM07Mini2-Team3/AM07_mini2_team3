package com.workhelper.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import com.workhelper.entity.LeaveType;

public record LeaveRequestCreateRequest(
		@NotNull LeaveType type,
		@NotNull LocalDate startDate,
		@NotNull LocalDate endDate,
		@Size(max = 200) String reason) {
}
