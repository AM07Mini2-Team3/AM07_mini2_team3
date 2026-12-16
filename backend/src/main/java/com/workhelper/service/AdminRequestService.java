package com.workhelper.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.dto.LeaveResponse;
import com.workhelper.dto.SupplyResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.entity.Employee;
import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.SupplyRequestRepository;

@Service
@Transactional(readOnly = true)
public class AdminRequestService {

	private final EmployeeRepository employeeRepository;
	private final LeaveRequestRepository leaveRequestRepository;
	private final SupplyRequestRepository supplyRequestRepository;

	public AdminRequestService(
			EmployeeRepository employeeRepository,
			LeaveRequestRepository leaveRequestRepository,
			SupplyRequestRepository supplyRequestRepository) {
		this.employeeRepository = employeeRepository;
		this.leaveRequestRepository = leaveRequestRepository;
		this.supplyRequestRepository = supplyRequestRepository;
	}

	public PageResponse<LeaveResponse> getLeaveRequests(RequestStatus status, int page, int size) {
		PageRequest pageable = PageRequest.of(
				page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
		Page<LeaveRequest> requests = leaveRequestRepository.findAllByStatusWithEmployee(status, pageable);
		return PageResponse.from(requests, LeaveResponse::fromAdminList);
	}

	public PageResponse<SupplyResponse> getSupplyRequests(RequestStatus status, int page, int size) {
		PageRequest pageable = PageRequest.of(
				page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
		Page<SupplyRequest> requests = supplyRequestRepository.findAllByStatusWithEmployee(status, pageable);
		return PageResponse.from(requests, SupplyResponse::fromAdminList);
	}

	@Transactional
	public LeaveResponse approveLeave(Long requestId) {
		LeaveRequest request = leaveRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		requirePending(request.getStatus());
		Employee employee = employeeRepository.findByIdForUpdate(request.getEmployee().getId())
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		if (request.getDays().compareTo(employee.getRemainingLeave()) > 0) {
			throw new BusinessException(ErrorCode.INSUFFICIENT_LEAVE);
		}
		employee.useLeave(request.getDays());
		request.approve();
		return LeaveResponse.from(request);
	}

	@Transactional
	public LeaveResponse rejectLeave(Long requestId, String rejectReason) {
		LeaveRequest request = leaveRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		request.reject(rejectReason);
		return LeaveResponse.from(request);
	}

	@Transactional
	public SupplyResponse approveSupply(Long requestId) {
		SupplyRequest request = supplyRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		request.approve();
		return SupplyResponse.from(request);
	}

	@Transactional
	public SupplyResponse rejectSupply(Long requestId, String rejectReason) {
		SupplyRequest request = supplyRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		request.reject(rejectReason);
		return SupplyResponse.from(request);
	}

	private void requirePending(RequestStatus status) {
		if (status != RequestStatus.PENDING) {
			throw new BusinessException(ErrorCode.INVALID_STATUS);
		}
	}
}
