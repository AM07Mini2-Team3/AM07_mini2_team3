package com.workhelper.dto;

import com.workhelper.entity.Employee;

public record EmployeeResponse(
		Long id,
		String name,
		String position,
		String departmentName) {

	public static EmployeeResponse from(Employee employee) {
		return new EmployeeResponse(
				employee.getId(),
				employee.getName(),
				employee.getPosition(),
				employee.getDepartment().getName());
	}
}
