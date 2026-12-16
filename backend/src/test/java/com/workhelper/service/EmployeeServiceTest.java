package com.workhelper.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.workhelper.dto.MyInfoResponse;
import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;

@ExtendWith(MockitoExtension.class)
class EmployeeServiceTest {

	@Mock
	private EmployeeRepository employeeRepository;

	@InjectMocks
	private EmployeeService employeeService;

	@Test
	void returnsEmployeeProfileAndCalculatedLeaveBalance() {
		Department department = new Department("개발팀", "개발");
		Employee employee = new Employee("홍길동", "hong@example.com", null, "사원", department);
		employee.useLeave(new BigDecimal("2.5"));
		when(employeeRepository.findById(7L)).thenReturn(Optional.of(employee));

		MyInfoResponse response = employeeService.getMyInfo(7L);

		assertEquals("hong@example.com", response.email());
		assertEquals("개발팀", response.departmentName());
		assertEquals(new BigDecimal("15.0"), response.totalLeave());
		assertEquals(new BigDecimal("2.5"), response.usedLeave());
		assertEquals(new BigDecimal("12.5"), response.remainingLeave());
		verify(employeeRepository).findById(7L);
	}

	@Test
	void rejectsMissingEmployee() {
		when(employeeRepository.findById(9L)).thenReturn(Optional.empty());

		BusinessException exception = assertThrows(
				BusinessException.class,
				() -> employeeService.getMyInfo(9L));

		assertEquals(ErrorCode.NOT_FOUND, exception.getErrorCode());
	}
}
