package com.workhelper.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import com.workhelper.dto.LeaveResponse;
import com.workhelper.dto.SupplyResponse;
import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.LeaveType;
import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.SupplyRequestRepository;

@ExtendWith(MockitoExtension.class)
class AdminRequestServiceTest {

	@Mock
	private EmployeeRepository employeeRepository;

	@Mock
	private LeaveRequestRepository leaveRequestRepository;

	@Mock
	private SupplyRequestRepository supplyRequestRepository;

	@InjectMocks
	private AdminRequestService adminRequestService;

	@Test
	void approvalConsumesLeaveBalanceInSameServiceTransaction() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		when(employee.getRemainingLeave()).thenReturn(new BigDecimal("10.0"));
		LeaveRequest request = leaveRequest(employee);
		when(leaveRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));
		when(employeeRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(employee));
		when(leaveRequestRepository
				.existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						1L, RequestStatus.APPROVED, 4L, request.getEndDate(), request.getStartDate()))
				.thenReturn(false);

		LeaveResponse response = adminRequestService.approveLeave(4L);

		assertEquals(RequestStatus.APPROVED, response.status());
		verify(employeeRepository).findByIdForUpdate(1L);
		verify(employee).useLeave(new BigDecimal("2.0"));
	}

	@Test
	void doesNotApproveLeaveWhenBalanceIsInsufficient() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		when(employee.getRemainingLeave()).thenReturn(new BigDecimal("1.0"));
		LeaveRequest request = leaveRequest(employee);
		when(leaveRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));
		when(employeeRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(employee));
		when(leaveRequestRepository
				.existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						1L, RequestStatus.APPROVED, 4L, request.getEndDate(), request.getStartDate()))
				.thenReturn(false);

		BusinessException exception = assertThrows(
				BusinessException.class, () -> adminRequestService.approveLeave(4L));

		assertEquals(ErrorCode.INSUFFICIENT_LEAVE, exception.getErrorCode());
		assertEquals(RequestStatus.PENDING, request.getStatus());
		verify(employee, never()).useLeave(new BigDecimal("2.0"));
	}

	@Test
	void rejectsOnlyPendingSupplyRequestsAndStoresReason() {
		Employee employee = employee();
		SupplyRequest request = new SupplyRequest(employee, "모니터", 1, null);
		when(supplyRequestRepository.findByIdForUpdate(8L)).thenReturn(Optional.of(request));

		SupplyResponse response = adminRequestService.rejectSupply(8L, "예산 부족");

		assertEquals(RequestStatus.REJECTED, response.status());
		assertEquals("예산 부족", response.rejectReason());
	}

	@Test
	void refusesToProcessAlreadyApprovedRequests() {
		Employee employee = employee();
		LeaveRequest request = leaveRequest(employee);
		request.approve();
		when(leaveRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));

		BusinessException exception = assertThrows(
				BusinessException.class, () -> adminRequestService.approveLeave(4L));

		assertEquals(ErrorCode.INVALID_STATUS, exception.getErrorCode());
		verify(employeeRepository, never()).findByIdForUpdate(1L);
	}

	@Test
	void refusesToApproveLeaveOverlappingAnAlreadyApprovedRequest() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		LeaveRequest request = leaveRequest(employee);
		when(leaveRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));
		when(employeeRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(employee));
		when(leaveRequestRepository
				.existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						1L, RequestStatus.APPROVED, 4L, request.getEndDate(), request.getStartDate()))
				.thenReturn(true);

		BusinessException exception = assertThrows(
				BusinessException.class, () -> adminRequestService.approveLeave(4L));

		assertEquals(ErrorCode.OVERLAPPING_LEAVE_REQUEST, exception.getErrorCode());
		assertEquals(RequestStatus.PENDING, request.getStatus());
		verify(employee, never()).useLeave(new BigDecimal("2.0"));
	}

	@Test
	void returnsApplicantDetailsAndAppliesRequestedSortToAdminLists() {
		Employee employee = employee();
		when(employee.getName()).thenReturn("테스트 직원");
		Department department = mock(Department.class);
		when(department.getName()).thenReturn("개발팀");
		when(employee.getDepartment()).thenReturn(department);
		LeaveRequest leaveRequest = leaveRequest(employee);
		SupplyRequest supplyRequest = new SupplyRequest(employee, "모니터", 1, null);
		Sort sort = Sort.by(Sort.Direction.ASC, "createdAt")
				.and(Sort.by(Sort.Direction.ASC, "id"));
		PageRequest pageable = PageRequest.of(0, 10, sort);
		when(leaveRequestRepository.findAllByStatusWithEmployee(RequestStatus.PENDING, pageable))
				.thenReturn(new PageImpl<>(List.of(leaveRequest)));
		when(supplyRequestRepository.findAllByStatusWithEmployee(RequestStatus.PENDING, pageable))
				.thenReturn(new PageImpl<>(List.of(supplyRequest)));

		LeaveResponse leaveResponse = adminRequestService.getLeaveRequests(
				RequestStatus.PENDING, 0, 10, "createdAt,asc").content().get(0);
		SupplyResponse supplyResponse = adminRequestService.getSupplyRequests(
				RequestStatus.PENDING, 0, 10, "createdAt,asc").content().get(0);

		assertEquals("테스트 직원", leaveResponse.employeeName());
		assertEquals("개발팀", leaveResponse.departmentName());
		assertEquals("테스트 직원", supplyResponse.employeeName());
		assertEquals("개발팀", supplyResponse.departmentName());
	}

	@Test
	void sortsLeaveRequestsByStartDateWithStableIdTieBreaker() {
		PageRequest pageable = PageRequest.of(0, 10,
				Sort.by(Sort.Direction.DESC, "startDate").and(Sort.by(Sort.Direction.ASC, "id")));
		when(leaveRequestRepository.findAllByStatusWithEmployee(RequestStatus.PENDING, pageable))
				.thenReturn(new PageImpl<>(List.of()));

		assertDoesNotThrow(() ->
				adminRequestService.getLeaveRequests(RequestStatus.PENDING, 0, 10, "startDate,desc"));
		verify(leaveRequestRepository).findAllByStatusWithEmployee(RequestStatus.PENDING, pageable);
	}

	@Test
	void rejectsMalformedAndUnapprovedAdminSortParameters() {
		for (String sort : List.of(
				"nope,asc",
				"createdAt,sideways",
				"employee.password,asc",
				"createdAt",
				"createdAt,desc,id,asc")) {
			BusinessException exception = assertThrows(
					BusinessException.class,
					() -> adminRequestService.getLeaveRequests(RequestStatus.PENDING, 0, 10, sort));
			assertEquals(ErrorCode.INVALID_INPUT, exception.getErrorCode());
		}

		BusinessException supplySortException = assertThrows(
				BusinessException.class,
				() -> adminRequestService.getSupplyRequests(
						RequestStatus.PENDING, 0, 10, "startDate,asc"));
		assertEquals(ErrorCode.INVALID_INPUT, supplySortException.getErrorCode());
	}

	private Employee employee() {
		return mock(Employee.class);
	}

	private LeaveRequest leaveRequest(Employee employee) {
		LeaveRequest request = new LeaveRequest(
				employee,
				LeaveType.ANNUAL,
				LocalDate.now().plusDays(1),
				LocalDate.now().plusDays(2),
				new BigDecimal("2.0"),
				null);
		ReflectionTestUtils.setField(request, "id", 4L);
		return request;
	}
}
