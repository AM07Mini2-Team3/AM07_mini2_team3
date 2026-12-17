package com.workhelper.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.DayOfWeek;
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

@ExtendWith(MockitoExtension.class)
class LeaveServiceTest {

	@Mock
	private EmployeeRepository employeeRepository;

	@Mock
	private LeaveRequestRepository leaveRequestRepository;

	@InjectMocks
	private LeaveService leaveService;

	@Test
	void createsAnnualRequestExcludingWeekendsFromDayCount() {
		Employee employee = employee();
		when(employee.getRemainingLeave()).thenReturn(new BigDecimal("15.0"));
		LocalDate nextMonday = LocalDate.now().with(java.time.temporal.TemporalAdjusters.next(DayOfWeek.MONDAY));
		LocalDate start = nextMonday.plusDays(4);
		LocalDate end = start.plusDays(3);
		when(employeeRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(employee));
		when(leaveRequestRepository.save(any(LeaveRequest.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		LeaveResponse response = leaveService.create(
				1L, new LeaveRequestCreateRequest(LeaveType.ANNUAL, start, end, "개인 일정"));

		assertEquals("ANNUAL", response.type());
		assertEquals(new BigDecimal("2.0"), response.days());
		assertEquals(RequestStatus.PENDING, response.status());
		assertNull(response.employeeName());
		verify(leaveRequestRepository)
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						1L, List.of(RequestStatus.PENDING, RequestStatus.APPROVED), end, start);
	}

	@Test
	void rejectsNewRequestWhenPendingOrApprovedLeaveOverlaps() {
		Employee employee = employee();
		LocalDate start = LocalDate.now().plusDays(1);
		LocalDate end = start.plusDays(2);
		when(employeeRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(employee));
		when(leaveRequestRepository
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						1L, List.of(RequestStatus.PENDING, RequestStatus.APPROVED), end, start))
				.thenReturn(true);

		BusinessException exception = assertThrows(
				BusinessException.class,
				() -> leaveService.create(
						1L, new LeaveRequestCreateRequest(LeaveType.ANNUAL, start, end, null)));

		assertEquals(ErrorCode.OVERLAPPING_LEAVE_REQUEST, exception.getErrorCode());
		verifyNoInteractions(employee);
		verify(leaveRequestRepository, org.mockito.Mockito.never()).save(any(LeaveRequest.class));
	}

	@Test
	void rejectsPastDatesAndHalfDayRanges() {
		assertEquals(ErrorCode.INVALID_DATE_RANGE,
				assertThrows(BusinessException.class, () -> leaveService.create(
						1L,
						new LeaveRequestCreateRequest(
								LeaveType.ANNUAL, LocalDate.now().minusDays(1), LocalDate.now(), null)))
						.getErrorCode());

		LocalDate start = LocalDate.now().plusDays(1);
		assertEquals(ErrorCode.INVALID_DATE_RANGE,
				assertThrows(BusinessException.class, () -> leaveService.create(
						1L,
						new LeaveRequestCreateRequest(LeaveType.HALF, start, start.plusDays(1), null)))
						.getErrorCode());
	}

	@Test
	void rejectsAnnualRequestContainingOnlyWeekendDays() {
		LocalDate nextSaturday = LocalDate.now().with(
				java.time.temporal.TemporalAdjusters.next(DayOfWeek.SATURDAY));

		BusinessException exception = assertThrows(
				BusinessException.class,
				() -> leaveService.create(1L, new LeaveRequestCreateRequest(
						LeaveType.ANNUAL, nextSaturday, nextSaturday.plusDays(1), null)));

		assertEquals(ErrorCode.INVALID_DATE_RANGE, exception.getErrorCode());
	}

	@Test
	void acceptsSickLeaveUpToFiveCalendarDays() {
		Employee employee = employee();
		LocalDate start = LocalDate.now().plusDays(1);
		when(employee.getRemainingLeave()).thenReturn(new BigDecimal("15.0"));
		when(employeeRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(employee));
		when(leaveRequestRepository.save(any(LeaveRequest.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		LeaveResponse singleDayResponse = leaveService.create(
				1L, new LeaveRequestCreateRequest(LeaveType.SICK, start, start, null));
		LeaveResponse fiveDayResponse = leaveService.create(
				1L, new LeaveRequestCreateRequest(LeaveType.SICK, start, start.plusDays(4), null));

		assertEquals("SICK", singleDayResponse.type());
		assertEquals(new BigDecimal("0.0"), singleDayResponse.days());
		assertEquals("SICK", fiveDayResponse.type());
		assertEquals(new BigDecimal("0.0"), fiveDayResponse.days());
	}

	@Test
	void rejectsSickLeaveLongerThanFiveDaysOrWithReversedDatesBeforePersistence() {
		LocalDate start = LocalDate.now().plusDays(1);

		for (LocalDate end : List.of(
				start.plusDays(5),
				LocalDate.of(9999, 12, 31),
				start.minusDays(1))) {
			BusinessException exception = assertThrows(
					BusinessException.class,
					() -> leaveService.create(
							1L, new LeaveRequestCreateRequest(LeaveType.SICK, start, end, null)));
			assertEquals(ErrorCode.INVALID_DATE_RANGE, exception.getErrorCode());
		}

		verifyNoInteractions(employeeRepository, leaveRequestRepository);
	}

	@Test
	void filtersMyRequestsAndSortsNewestFirst() {
		Employee employee = employee();
		LeaveRequest request = new LeaveRequest(
				employee, LeaveType.HALF, LocalDate.now().plusDays(1), LocalDate.now().plusDays(1),
				new BigDecimal("0.5"), null);
		PageRequest pageable = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt"));
		when(leaveRequestRepository.findByEmployeeIdAndStatus(1L, RequestStatus.PENDING, pageable))
				.thenReturn(new PageImpl<>(List.of(request)));

		PageResponse<LeaveResponse> response =
				leaveService.getMyRequests(1L, RequestStatus.PENDING, 0, 10);

		assertEquals(1, response.totalElements());
		assertEquals("HALF", response.content().get(0).type());
		verify(leaveRequestRepository).findByEmployeeIdAndStatus(1L, RequestStatus.PENDING, pageable);
	}

	@Test
	void cancelsOnlyOwnPendingRequest() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		LeaveRequest request = new LeaveRequest(
				employee, LeaveType.ANNUAL, LocalDate.now().plusDays(1), LocalDate.now().plusDays(1),
				new BigDecimal("1.0"), null);
		when(leaveRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));

		LeaveResponse response = leaveService.cancel(1L, 4L);

		assertEquals(RequestStatus.CANCELED, response.status());
	}

	@Test
	void rejectsCancelingAnotherEmployeesRequest() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		LeaveRequest request = new LeaveRequest(
				employee, LeaveType.ANNUAL, LocalDate.now().plusDays(1), LocalDate.now().plusDays(1),
				new BigDecimal("1.0"), null);
		when(leaveRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));

		BusinessException exception = assertThrows(
				BusinessException.class, () -> leaveService.cancel(2L, 4L));

		assertEquals(ErrorCode.FORBIDDEN, exception.getErrorCode());
	}

	private Employee employee() {
		return mock(Employee.class);
	}
}
