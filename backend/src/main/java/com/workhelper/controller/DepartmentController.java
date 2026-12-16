package com.workhelper.controller;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.workhelper.dto.DepartmentResponse;
import com.workhelper.dto.EmployeeResponse;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.service.DepartmentService;

@Validated
/** 부서 목록과 부서별 직원 페이징 조회 API를 제공합니다. */
@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

	private final DepartmentService departmentService;

	public DepartmentController(DepartmentService departmentService) {
		this.departmentService = departmentService;
	}

	@GetMapping
	public ApiResponse<java.util.List<DepartmentResponse>> getDepartments() {
		return ApiResponse.success(departmentService.getDepartments());
	}

	@GetMapping("/{id}/employees")
	public ApiResponse<PageResponse<EmployeeResponse>> getDepartmentEmployees(
			@PathVariable @Min(1) Long id,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "10") @Min(1) @Max(50) int size) {
		return ApiResponse.success(departmentService.getDepartmentEmployees(id, page, size));
	}
}
