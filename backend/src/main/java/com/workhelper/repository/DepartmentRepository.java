package com.workhelper.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.workhelper.entity.Department;

/** 부서 저장·조회와 이름 중복 확인 기능을 제공합니다. */
public interface DepartmentRepository extends JpaRepository<Department, Long> {

	Optional<Department> findByNameIgnoreCase(String name);

	boolean existsByNameIgnoreCase(String name);
}
