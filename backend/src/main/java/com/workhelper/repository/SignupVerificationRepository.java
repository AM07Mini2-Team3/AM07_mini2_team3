package com.workhelper.repository;

import com.workhelper.entity.SignupVerification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SignupVerificationRepository
        extends JpaRepository<SignupVerification, Long> {

    Optional<SignupVerification> findByEmployeeId(Long employeeId);
}