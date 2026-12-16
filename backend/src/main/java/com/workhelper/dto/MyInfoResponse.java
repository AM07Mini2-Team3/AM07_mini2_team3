package com.workhelper.dto;

import java.math.BigDecimal;

import com.workhelper.entity.Employee;

public record MyInfoResponse(
		Long id,
		String email,
		String name,
		String position,
		String departmentName,
		BigDecimal totalLeave,
		BigDecimal usedLeave,
		BigDecimal remainingLeave) {

	public static MyInfoResponse from(Employee employee) {
		return new MyInfoResponse(
				employee.getId(),
				employee.getEmail(),
				employee.getName(),
				employee.getPosition(),
				employee.getDepartment().getName(),
				employee.getTotalLeave(),
				employee.getUsedLeave(),
				employee.getRemainingLeave());
	}
}
