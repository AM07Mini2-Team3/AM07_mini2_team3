package com.workhelper.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.workhelper.dto.SupplyRequestCreateRequest;
import com.workhelper.dto.SupplyResponse;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.entity.RequestStatus;
import com.workhelper.security.CurrentEmployeeId;
import com.workhelper.service.SupplyService;

/** 비품 신청, 본인 신청 목록 조회와 대기 신청 취소 API를 제공합니다. */
@Validated
@RestController
@RequestMapping("/api/supplies")
public class SupplyController {

	private final SupplyService supplyService;

	public SupplyController(SupplyService supplyService) {
		this.supplyService = supplyService;
	}

	/** 로그인한 직원의 비품 신청을 등록합니다. */
	@PostMapping
	public ApiResponse<SupplyResponse> create(
			@Valid @RequestBody SupplyRequestCreateRequest request,
			@AuthenticationPrincipal(expression = "id") Long employeeId) {
		return ApiResponse.success(supplyService.create(CurrentEmployeeId.from(employeeId), request));
	}

	/** 로그인한 직원의 비품 신청 목록을 상태별로 페이지 조회합니다. */
	@GetMapping("/me")
	public ApiResponse<PageResponse<SupplyResponse>> getMyRequests(
			@RequestParam(required = false) RequestStatus status,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "10") @Min(1) @Max(50) int size,
			@AuthenticationPrincipal(expression = "id") Long employeeId) {
		return ApiResponse.success(supplyService.getMyRequests(
				CurrentEmployeeId.from(employeeId), status, page, size));
	}

	/** 본인의 대기 중인 비품 신청을 취소합니다. */
	@PatchMapping("/{id}/cancel")
	public ApiResponse<SupplyResponse> cancel(
			@PathVariable @Min(1) Long id,
			@AuthenticationPrincipal(expression = "id") Long employeeId) {
		return ApiResponse.success(supplyService.cancel(CurrentEmployeeId.from(employeeId), id));
	}
}
