package com.workhelper.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.workhelper.entity.Employee;

import jakarta.persistence.LockModeType;

/** 직원 저장·조회와 이메일 및 부서별 검색 기능을 제공합니다. */
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    Optional<Employee> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Page<Employee> findAllByDepartment_Id(
            Long departmentId,
            Pageable pageable
    );

	Page<Employee> findAllByDepartment_Id(Long departmentId, Pageable pageable);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select e from Employee e where e.id = :id")
	Optional<Employee> findByIdForUpdate(@Param("id") Long id);
}
    // 동시 계정 등록 방지를 위한 직원 조회
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Employee e where e.email = :email")
    Optional<Employee> findByEmailForUpdate(
            @Param("email") String email
    );
}
