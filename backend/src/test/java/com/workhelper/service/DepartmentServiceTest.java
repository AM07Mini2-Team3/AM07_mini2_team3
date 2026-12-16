package com.workhelper.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import com.workhelper.dto.EmployeeResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.DepartmentRepository;
import com.workhelper.repository.EmployeeRepository;

@ExtendWith(MockitoExtension.class)
class DepartmentServiceTest {

	@Mock
	private DepartmentRepository departmentRepository;

	@Mock
	private EmployeeRepository employeeRepository;

	@InjectMocks
	private DepartmentService departmentService;

	@Test
	void returnsPagedDepartmentEmployeesWithoutPrivateFields() {
		Department department = new Department("개발팀", "개발");
		Employee employee = new Employee("홍길동", "hong@example.com", "010-0000-0000", "사원", department);
		when(departmentRepository.existsById(3L)).thenReturn(true);
		when(employeeRepository.findAllByDepartment_Id(3L,
				PageRequest.of(0, 10, Sort.by(Sort.Direction.ASC, "name"))))
				.thenReturn(new PageImpl<>(List.of(employee)));

		PageResponse<EmployeeResponse> response = departmentService.getDepartmentEmployees(3L, 0, 10);

		assertEquals(1, response.totalElements());
		assertEquals("홍길동", response.content().get(0).name());
		assertEquals("개발팀", response.content().get(0).departmentName());
		verify(employeeRepository).findAllByDepartment_Id(3L,
				PageRequest.of(0, 10, Sort.by(Sort.Direction.ASC, "name")));
	}

	@Test
	void rejectsNonexistentDepartment() {
		when(departmentRepository.existsById(99L)).thenReturn(false);

		BusinessException exception = assertThrows(
				BusinessException.class,
				() -> departmentService.getDepartmentEmployees(99L, 0, 10));

		assertEquals(ErrorCode.NOT_FOUND, exception.getErrorCode());
	}
}
