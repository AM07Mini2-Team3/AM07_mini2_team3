package com.workhelper.service;

import java.util.Locale;
import java.util.Set;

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

	private static final Set<String> LEAVE_SORT_FIELDS = Set.of("createdAt", "startDate");
	private static final Set<String> SUPPLY_SORT_FIELDS = Set.of("createdAt");
	private static final String INVALID_SORT_MESSAGE =
			"정렬 기준은 허용된 필드와 asc 또는 desc 방향을 사용해야 합니다.";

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

	public PageResponse<LeaveResponse> getLeaveRequests(
			RequestStatus status, int page, int size, String sortParameter) {
		PageRequest pageable = PageRequest.of(page, size, parseSort(sortParameter, LEAVE_SORT_FIELDS));
		Page<LeaveRequest> requests = leaveRequestRepository.findAllByStatusWithEmployee(status, pageable);
		return PageResponse.from(requests, LeaveResponse::fromAdminList);
	}

	public PageResponse<SupplyResponse> getSupplyRequests(
			RequestStatus status, int page, int size, String sortParameter) {
		PageRequest pageable = PageRequest.of(page, size, parseSort(sortParameter, SUPPLY_SORT_FIELDS));
		Page<SupplyRequest> requests = supplyRequestRepository.findAllByStatusWithEmployee(status, pageable);
		return PageResponse.from(requests, SupplyResponse::fromAdminList);
	}

	private Sort parseSort(String sortParameter, Set<String> allowedFields) {
		if (sortParameter == null) {
			return Sort.by(Sort.Direction.DESC, "createdAt")
					.and(Sort.by(Sort.Direction.ASC, "id"));
		}

		String[] parts = sortParameter.split(",", -1);
		if (parts.length != 2 || !allowedFields.contains(parts[0].trim())) {
			throw new BusinessException(ErrorCode.INVALID_INPUT, INVALID_SORT_MESSAGE);
		}

		Sort.Direction direction = switch (parts[1].trim().toLowerCase(Locale.ROOT)) {
			case "asc" -> Sort.Direction.ASC;
			case "desc" -> Sort.Direction.DESC;
			default -> throw new BusinessException(ErrorCode.INVALID_INPUT, INVALID_SORT_MESSAGE);
		};

		return Sort.by(direction, parts[0].trim()).and(Sort.by(Sort.Direction.ASC, "id"));
	}

	@Transactional
	public LeaveResponse approveLeave(Long requestId) {
		LeaveRequest request = leaveRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		requirePending(request.getStatus());
		Employee employee = employeeRepository.findByIdForUpdate(request.getEmployee().getId())
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		if (leaveRequestRepository
				.existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(),
						RequestStatus.APPROVED,
						request.getId(),
						request.getEndDate(),
						request.getStartDate())) {
			throw new BusinessException(ErrorCode.OVERLAPPING_LEAVE_REQUEST);
		}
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
