package com.workhelper.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;

import jakarta.persistence.LockModeType;

/** 비품 신청을 직원·상태별 페이지 조회 및 최근 신청 순으로 조회합니다. */
public interface SupplyRequestRepository extends JpaRepository<SupplyRequest, Long> {

	Page<SupplyRequest> findByEmployeeId(Long employeeId, Pageable pageable);

	Page<SupplyRequest> findByEmployeeIdAndStatus(Long employeeId, RequestStatus status, Pageable pageable);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select s from SupplyRequest s join fetch s.employee where s.id = :id")
	java.util.Optional<SupplyRequest> findByIdForUpdate(@Param("id") Long id);

	@Query("select s from SupplyRequest s join fetch s.employee where s.status = :status")
	Page<SupplyRequest> findAllByStatusWithEmployee(
			@Param("status") RequestStatus status,
			Pageable pageable);

	List<SupplyRequest> findTop5ByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
}
