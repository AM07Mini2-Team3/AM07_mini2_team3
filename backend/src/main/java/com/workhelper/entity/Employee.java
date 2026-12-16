package com.workhelper.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.hibernate.annotations.ColumnDefault;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 직원의 기본 정보, 계정 정보, 휴가 정보와 소속 부서를 저장합니다. */
@Entity
@Table(
        name = "employees",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_employees_email",
                columnNames = "email"
        )
)
public class Employee extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id; // 직원 ID

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String name; // 직원 이름

    @NotBlank
    @Email
    @Size(max = 254)
    @Column(nullable = false, length = 254)
    private String email; // 사내 이메일 및 로그인 ID

    @Size(max = 30)
    @Column(name = "phone_number", length = 30)
    private String phoneNumber; // 연락처

    @Size(max = 100)
    @Column(length = 100)
    private String position; // 직급

    @Size(max = 255)
    @Column(length = 255)
    private String password; // 계정 비밀번호 해시 (미등록 직원은 null)

    @ColumnDefault("0")
    @Column(name = "token_version", nullable = false)
    private long tokenVersion = 0L; // JWT 토큰 버전

    @NotBlank
    @Size(max = 50)
    @ColumnDefault("'ROLE_EMPLOYEE'")
    @Column(nullable = false, length = 50)
    private String roles = "ROLE_EMPLOYEE"; // 직원 권한 목록

    @NotNull
    @DecimalMin("0.0")
    @Digits(integer = 3, fraction = 1)
    @ColumnDefault("15.0")
    @Column(
            name = "total_leave",
            nullable = false,
            precision = 4,
            scale = 1
    )
    private BigDecimal totalLeave = new BigDecimal("15.0"); // 연간 부여 휴가 일수

    @NotNull
    @DecimalMin("0.0")
    @Digits(integer = 3, fraction = 1)
    @ColumnDefault("0.0")
    @Column(
            name = "used_leave",
            nullable = false,
            precision = 4,
            scale = 1
    )
    private BigDecimal usedLeave = BigDecimal.ZERO.setScale(1); // 사용한 휴가 일수

    @Column(name = "registered_at")
    private LocalDateTime registeredAt; // 계정 등록 시각

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department; // 소속 부서

    protected Employee() {
    }

    public Employee(
            String name,
            String email,
            String phoneNumber,
            String position,
            Department department
    ) {
        this.name = name;
        setEmail(email);
        this.phoneNumber = phoneNumber;
        this.position = position;
        this.department = department;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email == null
                ? null
                : email.trim().toLowerCase(Locale.ROOT);
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getPosition() {
        return position;
    }

    public void setPosition(String position) {
        this.position = position;
    }

    public String getPassword() {
        return password;
    }

    public long getTokenVersion() {
        return tokenVersion;
    }

    public String getRoles() {
        return roles;
    }

    public void setRoles(String roles) {
        this.roles = Objects.requireNonNull(
                roles,
                "roles must not be null"
        );
    }

    // JWT 발급 및 검증에 사용할 권한 반환
    public String getAuthenticationRole() {

        List<String> roleList = Arrays.stream(roles.split(","))
                .map(String::trim)
                .toList();

        if (roleList.contains("ROLE_ADMIN")) {
            return "ADMIN";
        }

        if (roleList.contains("ROLE_EMPLOYEE")) {
            return "EMPLOYEE";
        }

        throw new IllegalArgumentException("잘못된 직원 권한");
    }

    public BigDecimal getTotalLeave() {
        return totalLeave;
    }

    public void setTotalLeave(BigDecimal totalLeave) {

        Objects.requireNonNull(
                totalLeave,
                "totalLeave must not be null"
        );

        if (totalLeave.signum() < 0
                || totalLeave.compareTo(usedLeave) < 0) {

            throw new IllegalArgumentException(
                    "Total leave must not be less than used leave"
            );
        }

        this.totalLeave = totalLeave;
    }

    public BigDecimal getUsedLeave() {
        return usedLeave;
    }

    public LocalDateTime getRegisteredAt() {
        return registeredAt;
    }

    public boolean isRegistered() {
        return password != null;
    }

    public void register(String encodedPassword) {

        if (isRegistered()) {
            throw new IllegalStateException(
                    "Employee account is already registered"
            );
        }

        if (encodedPassword == null || encodedPassword.isBlank()) {
            throw new IllegalArgumentException(
                    "Encoded password must not be blank"
            );
        }

        password = encodedPassword;
        registeredAt = LocalDateTime.now();
    }

    // 계정 복구 시 기존 비밀번호 및 JWT 무효화
    public void resetAccount() {

        password = null;
        registeredAt = null;
        tokenVersion++;
    }

    public BigDecimal getRemainingLeave() {
        return totalLeave.subtract(usedLeave);
    }

    public void useLeave(BigDecimal days) {

        if (days == null || days.signum() < 0) {
            throw new IllegalArgumentException(
                    "Leave days must not be negative"
            );
        }

        if (days.signum() == 0) {
            return;
        }

        if (days.compareTo(getRemainingLeave()) > 0) {
            throw new IllegalArgumentException(
                    "Leave days exceed the remaining balance"
            );
        }

        usedLeave = usedLeave.add(days);
    }

    public Department getDepartment() {
        return department;
    }

    public void setDepartment(Department department) {
        this.department = department;
    }
}