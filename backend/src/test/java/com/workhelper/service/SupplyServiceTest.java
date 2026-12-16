package com.workhelper.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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

@ExtendWith(MockitoExtension.class)
class SupplyServiceTest {

	@Mock
	private EmployeeRepository employeeRepository;

	@Mock
	private SupplyRequestRepository supplyRequestRepository;

	@InjectMocks
	private SupplyService supplyService;

	@Test
	void createsSupplyRequestForCurrentEmployee() {
		Employee employee = employee();
		when(employee.getName()).thenReturn("테스트 직원");
		when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
		when(supplyRequestRepository.save(any(SupplyRequest.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		SupplyResponse response = supplyService.create(
				1L, new SupplyRequestCreateRequest("모니터", 2, "업무용"));

		assertEquals("모니터", response.itemName());
		assertEquals(2, response.quantity());
		assertEquals("테스트 직원", response.employeeName());
		assertEquals(RequestStatus.PENDING, response.status());
	}

	@Test
	void returnsPagedRequestsFilteredByStatus() {
		Employee employee = employee();
		when(employee.getName()).thenReturn("테스트 직원");
		SupplyRequest request = new SupplyRequest(employee, "모니터", 1, null);
		when(supplyRequestRepository.findByEmployeeIdAndStatus(
				1L, RequestStatus.PENDING,
				PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt"))))
				.thenReturn(new PageImpl<>(List.of(request)));

		PageResponse<SupplyResponse> response =
				supplyService.getMyRequests(1L, RequestStatus.PENDING, 0, 10);

		assertEquals(1, response.totalElements());
		assertEquals("모니터", response.content().get(0).itemName());
	}

	@Test
	void cancelsOwnPendingRequestOnly() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		when(employee.getName()).thenReturn("테스트 직원");
		SupplyRequest request = new SupplyRequest(employee, "모니터", 1, null);
		when(supplyRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));

		SupplyResponse response = supplyService.cancel(1L, 4L);

		assertEquals(RequestStatus.CANCELED, response.status());
	}

	@Test
	void rejectsCancelingAnotherEmployeesRequest() {
		Employee employee = employee();
		when(employee.getId()).thenReturn(1L);
		SupplyRequest request = new SupplyRequest(employee, "모니터", 1, null);
		when(supplyRequestRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(request));

		BusinessException exception = assertThrows(
				BusinessException.class, () -> supplyService.cancel(2L, 4L));

		assertEquals(ErrorCode.FORBIDDEN, exception.getErrorCode());
		verify(supplyRequestRepository).findByIdForUpdate(4L);
	}

	private Employee employee() {
		return mock(Employee.class);
	}
}
