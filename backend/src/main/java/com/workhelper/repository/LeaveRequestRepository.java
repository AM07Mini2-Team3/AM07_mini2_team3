package com.workhelper.repository;

import java.util.List;
import java.util.Collection;
import java.time.LocalDate;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.RequestStatus;

import jakarta.persistence.LockModeType;

/** 휴가 신청을 직원·상태별 페이지 조회 및 최근 신청 순으로 조회합니다. */
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

	Page<LeaveRequest> findByEmployeeId(Long employeeId, Pageable pageable);

	Page<LeaveRequest> findByEmployeeIdAndStatus(Long employeeId, RequestStatus status, Pageable pageable);

	boolean existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
			Long employeeId,
			Collection<RequestStatus> statuses,
			LocalDate endDate,
			LocalDate startDate);

	boolean existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
			Long employeeId,
			RequestStatus status,
			Long excludedRequestId,
			LocalDate endDate,
			LocalDate startDate);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select l from LeaveRequest l join fetch l.employee where l.id = :id")
	java.util.Optional<LeaveRequest> findByIdForUpdate(@Param("id") Long id);

	@Query("select l from LeaveRequest l join fetch l.employee where l.status = :status")
	Page<LeaveRequest> findAllByStatusWithEmployee(
			@Param("status") RequestStatus status,
			Pageable pageable);

	List<LeaveRequest> findTop5ByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
}
