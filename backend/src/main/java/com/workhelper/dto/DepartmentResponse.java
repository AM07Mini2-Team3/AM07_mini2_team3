package com.workhelper.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.workhelper.entity.Department;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DepartmentResponse(Long id, String name, String description) {

	public static DepartmentResponse from(Department department) {
		return new DepartmentResponse(department.getId(), department.getName(), department.getDescription());
	}
}
