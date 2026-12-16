package com.workhelper.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.dto.DepartmentResponse;
import com.workhelper.dto.EmployeeResponse;
import com.workhelper.dto.common.PageResponse;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.DepartmentRepository;
import com.workhelper.repository.EmployeeRepository;

@Service
@Transactional(readOnly = true)
public class DepartmentService {

	private final DepartmentRepository departmentRepository;
	private final EmployeeRepository employeeRepository;

	public DepartmentService(DepartmentRepository departmentRepository, EmployeeRepository employeeRepository) {
		this.departmentRepository = departmentRepository;
		this.employeeRepository = employeeRepository;
	}

	public java.util.List<DepartmentResponse> getDepartments() {
		return departmentRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
				.map(DepartmentResponse::from)
				.toList();
	}

	public PageResponse<EmployeeResponse> getDepartmentEmployees(Long departmentId, int page, int size) {
		if (!departmentRepository.existsById(departmentId)) {
			throw new BusinessException(ErrorCode.NOT_FOUND);
		}
		Page<EmployeeResponse> employees = employeeRepository
				.findAllByDepartment_Id(
						departmentId,
						PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name")))
				.map(EmployeeResponse::from);
		return PageResponse.from(employees, employee -> employee);
	}
}
