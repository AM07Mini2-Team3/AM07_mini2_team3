package com.workhelper.service;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.dto.LeaveRequestCreateRequest;
import com.workhelper.dto.LeaveResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.entity.Employee;
import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.LeaveType;
import com.workhelper.entity.RequestStatus;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;

@Service
@Transactional(readOnly = true)
public class LeaveService {

	private static final long MAX_SICK_LEAVE_CALENDAR_DAYS = 5;

	private final EmployeeRepository employeeRepository;
	private final LeaveRequestRepository leaveRequestRepository;

	public LeaveService(EmployeeRepository employeeRepository, LeaveRequestRepository leaveRequestRepository) {
		this.employeeRepository = employeeRepository;
		this.leaveRequestRepository = leaveRequestRepository;
	}

	@Transactional
	public LeaveResponse create(Long employeeId, LeaveRequestCreateRequest request) {
		validateDates(request.type(), request.startDate(), request.endDate());
		Employee employee = employeeRepository.findByIdForUpdate(employeeId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		if (leaveRequestRepository
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employeeId,
						List.of(RequestStatus.PENDING, RequestStatus.APPROVED),
						request.endDate(),
						request.startDate())) {
			throw new BusinessException(ErrorCode.OVERLAPPING_LEAVE_REQUEST);
		}

		BigDecimal days = calculateDays(request.type(), request.startDate(), request.endDate());
		if (days.compareTo(employee.getRemainingLeave()) > 0) {
			throw new BusinessException(ErrorCode.INSUFFICIENT_LEAVE);
		}

		LeaveRequest leaveRequest = new LeaveRequest(
				employee, request.type(), request.startDate(), request.endDate(), days, request.reason());
		return LeaveResponse.from(leaveRequestRepository.save(leaveRequest));
	}

	public PageResponse<LeaveResponse> getMyRequests(
			Long employeeId, RequestStatus status, int page, int size) {
		PageRequest pageable = PageRequest.of(
				page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
		Page<LeaveRequest> requests = status == null
				? leaveRequestRepository.findByEmployeeId(employeeId, pageable)
				: leaveRequestRepository.findByEmployeeIdAndStatus(employeeId, status, pageable);
		return PageResponse.from(requests, LeaveResponse::from);
	}

	public LeaveResponse getById(Long employeeId, Long requestId, boolean administrator) {
		LeaveRequest request = leaveRequestRepository.findById(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		if (!administrator && !request.getEmployee().getId().equals(employeeId)) {
			throw new BusinessException(ErrorCode.FORBIDDEN);
		}
		return LeaveResponse.from(request);
	}

	@Transactional
	public LeaveResponse cancel(Long employeeId, Long requestId) {
		LeaveRequest request = leaveRequestRepository.findByIdForUpdate(requestId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		if (!request.getEmployee().getId().equals(employeeId)) {
			throw new BusinessException(ErrorCode.FORBIDDEN);
		}
		request.cancel();
		return LeaveResponse.from(request);
	}

	private void validateDates(LeaveType type, LocalDate startDate, LocalDate endDate) {
		if (endDate.isBefore(startDate)
				|| startDate.isBefore(LocalDate.now())
				|| (type == LeaveType.HALF && !startDate.equals(endDate))
				|| (type == LeaveType.ANNUAL && countWeekdays(startDate, endDate) == 0)
				|| (type == LeaveType.SICK
						&& ChronoUnit.DAYS.between(startDate, endDate) >= MAX_SICK_LEAVE_CALENDAR_DAYS)) {
			throw new BusinessException(ErrorCode.INVALID_DATE_RANGE);
		}
	}

	private BigDecimal calculateDays(LeaveType type, LocalDate startDate, LocalDate endDate) {
		return switch (type) {
			case HALF -> new BigDecimal("0.5");
			case SICK -> BigDecimal.ZERO.setScale(1);
			case ANNUAL -> BigDecimal.valueOf(countWeekdays(startDate, endDate)).setScale(1);
		};
	}

	private long countWeekdays(LocalDate startDate, LocalDate endDate) {
		long totalDays = ChronoUnit.DAYS.between(startDate, endDate) + 1;
		long completeWeeks = totalDays / 7;
		long weekdays = completeWeeks * 5;
		LocalDate remainderStart = startDate.plusDays(completeWeeks * 7);
		for (long day = 0; day < totalDays % 7; day++) {
			DayOfWeek dayOfWeek = remainderStart.plusDays(day).getDayOfWeek();
			if (dayOfWeek != DayOfWeek.SATURDAY && dayOfWeek != DayOfWeek.SUNDAY) {
				weekdays++;
			}
		}
		return weekdays;
	}
}
