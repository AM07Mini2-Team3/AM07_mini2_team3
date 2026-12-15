package com.workhelper.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.workhelper.entity.AccountInvite;

/** 직원 계정 초대 정보를 저장하고 직원 ID로 조회합니다. */
public interface AccountInviteRepository extends JpaRepository<AccountInvite, Long> {

	Optional<AccountInvite> findByEmployeeId(Long employeeId);
}
