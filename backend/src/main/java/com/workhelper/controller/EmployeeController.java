package com.workhelper.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.workhelper.dto.MyInfoResponse;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.security.CurrentEmployeeId;
import com.workhelper.service.EmployeeService;

/** 내 정보와 잔여 휴가 조회 API를 제공합니다. */
@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

	private final EmployeeService employeeService;

	public EmployeeController(EmployeeService employeeService) {
		this.employeeService = employeeService;
	}

	/** 로그인한 직원의 기본 정보와 잔여 휴가를 조회합니다. */
	@GetMapping("/me")
	public ApiResponse<MyInfoResponse> getMyInfo(
			@AuthenticationPrincipal(expression = "id") Long employeeId) {
		return ApiResponse.success(employeeService.getMyInfo(CurrentEmployeeId.from(employeeId)));
	}
}
