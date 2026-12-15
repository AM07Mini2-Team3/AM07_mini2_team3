package com.workhelper.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.workhelper.entity.Employee;

/** 직원 저장·조회와 이메일 및 부서별 검색 기능을 제공합니다. */
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

	Optional<Employee> findByEmailIgnoreCase(String email);

	boolean existsByEmailIgnoreCase(String email);

	Page<Employee> findAllByDepartment_Id(Long departmentId, Pageable pageable);
}
