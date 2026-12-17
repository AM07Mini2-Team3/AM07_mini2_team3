package com.workhelper.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import org.springframework.data.domain.Sort;
import org.springframework.data.web.SortDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.workhelper.dto.LeaveResponse;
import com.workhelper.dto.RejectRequest;
import com.workhelper.dto.SupplyResponse;
import com.workhelper.dto.common.ApiResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.entity.RequestStatus;
import com.workhelper.service.AdminRequestService;

/** 관리자용 휴가·비품 승인 대기 목록 조회, 승인과 반려 API를 제공합니다. */
@Validated
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

	private final AdminRequestService adminRequestService;

	public AdminController(AdminRequestService adminRequestService) {
		this.adminRequestService = adminRequestService;
	}

	/** 관리자의 휴가 신청 목록을 상태별로 페이지 조회합니다. */
	@GetMapping("/leaves")
	public ApiResponse<PageResponse<LeaveResponse>> getLeaveRequests(
			@RequestParam(defaultValue = "PENDING") RequestStatus status,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "10") @Min(1) @Max(50) int size,
			@SortDefault(sort = "createdAt", direction = Sort.Direction.DESC) Sort sort) {
		return ApiResponse.success(adminRequestService.getLeaveRequests(status, page, size, sort));
	}

	/** 대기 중인 휴가 신청을 승인하고 직원의 사용 휴가를 반영합니다. */
	@PatchMapping("/leaves/{id}/approve")
	public ApiResponse<LeaveResponse> approveLeave(@PathVariable @Min(1) Long id) {
		return ApiResponse.success(adminRequestService.approveLeave(id));
	}

	/** 휴가 신청을 반려하고 반려 사유를 저장합니다. */
	@PatchMapping("/leaves/{id}/reject")
	public ApiResponse<LeaveResponse> rejectLeave(
			@PathVariable @Min(1) Long id,
			@Valid @RequestBody RejectRequest request) {
		return ApiResponse.success(adminRequestService.rejectLeave(id, request.rejectReason()));
	}

	/** 관리자의 비품 신청 목록을 상태별로 페이지 조회합니다. */
	@GetMapping("/supplies")
	public ApiResponse<PageResponse<SupplyResponse>> getSupplyRequests(
			@RequestParam(defaultValue = "PENDING") RequestStatus status,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "10") @Min(1) @Max(50) int size,
			@SortDefault(sort = "createdAt", direction = Sort.Direction.DESC) Sort sort) {
		return ApiResponse.success(adminRequestService.getSupplyRequests(status, page, size, sort));
	}

	/** 대기 중인 비품 신청을 승인합니다. */
	@PatchMapping("/supplies/{id}/approve")
	public ApiResponse<SupplyResponse> approveSupply(@PathVariable @Min(1) Long id) {
		return ApiResponse.success(adminRequestService.approveSupply(id));
	}

	/** 비품 신청을 반려하고 반려 사유를 저장합니다. */
	@PatchMapping("/supplies/{id}/reject")
	public ApiResponse<SupplyResponse> rejectSupply(
			@PathVariable @Min(1) Long id,
			@Valid @RequestBody RejectRequest request) {
		return ApiResponse.success(adminRequestService.rejectSupply(id, request.rejectReason()));
	}
}
