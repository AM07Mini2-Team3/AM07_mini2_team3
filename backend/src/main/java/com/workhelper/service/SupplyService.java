package com.workhelper.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.dto.SupplyRequestCreateRequest;
import com.workhelper.dto.SupplyResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.entity.Employee;
import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.SupplyRequestRepository;

@Service
@Transactional(readOnly = true)
public class SupplyService {

	private final EmployeeRepository employeeRepository;
	private final SupplyRequestRepository supplyRequestRepository;

	public SupplyService(EmployeeRepository employeeRepository, SupplyRequestRepository supplyRequestRepository) {
		this.employeeRepository = employeeRepository;
		this.supplyRequestRepository = supplyRequestRepository;
	}

	@Transactional
	public SupplyResponse create(Long employeeId, SupplyRequestCreateRequest request) {
		Employee employee = employeeRepository.findById(employeeId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		SupplyRequest supplyRequest = new SupplyRequest(
				employee, request.itemName(), request.quantity(), request.reason());
		return SupplyResponse.from(supplyRequestRepository.save(supplyRequest));
	}

	public PageResponse<SupplyResponse> getMyRequests(
			Long employeeId, RequestStatus status, int page, int size) {
		PageRequest pageable = PageRequest.of(
				page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
		Page<SupplyRequest> requests = status == null
				? supplyRequestRepository.findByEmployeeId(employeeId, pageable)
				: supplyRequestRepository.findByEmployeeIdAndStatus(employeeId, status, pageable);
		return PageResponse.from(requests, SupplyResponse::from);
	}

	@Transactional
	public SupplyResponse cancel(Long employeeId, Long requestId) {
		SupplyRequest request = supplyRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		if (!request.getEmployee().getId().equals(employeeId)) {
			throw new BusinessException(ErrorCode.FORBIDDEN);
		}
		request.cancel();
		return SupplyResponse.from(request);
	}
}
