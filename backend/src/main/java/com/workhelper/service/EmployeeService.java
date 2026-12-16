package com.workhelper.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.dto.MyInfoResponse;
import com.workhelper.entity.Employee;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;

@Service
@Transactional(readOnly = true)
public class EmployeeService {

	private final EmployeeRepository employeeRepository;

	public EmployeeService(EmployeeRepository employeeRepository) {
		this.employeeRepository = employeeRepository;
	}

	public MyInfoResponse getMyInfo(Long employeeId) {
		Employee employee = employeeRepository.findById(employeeId)
				.orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
		return MyInfoResponse.from(employee);
	}
}
