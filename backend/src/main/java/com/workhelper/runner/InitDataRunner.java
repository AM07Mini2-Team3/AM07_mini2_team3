package com.workhelper.runner;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.entity.Notice;
import com.workhelper.repository.DepartmentRepository;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.NoticeRepository;

import jakarta.persistence.EntityManager;

@Component
@Profile({"demo", "prod & showcase"})
public class InitDataRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(InitDataRunner.class);
    private final EntityManager entityManager;
    private final DepartmentRepository departments;
    private final EmployeeRepository employees;
    private final NoticeRepository notices;
    private final SampleRequestRunner samples;
    private final PasswordEncoder encoder;
    private final Environment environment;

    public InitDataRunner(EntityManager entityManager, DepartmentRepository departments,
            EmployeeRepository employees, NoticeRepository notices, SampleRequestRunner samples,
            PasswordEncoder encoder, Environment environment) {
        this.entityManager = entityManager;
        this.departments = departments;
        this.employees = employees;
        this.notices = notices;
        this.samples = samples;
        this.encoder = encoder;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean demo = environment.matchesProfiles("demo");
        boolean showcase = environment.matchesProfiles("prod & showcase");
        if ((demo && environment.matchesProfiles("prod")) || (!demo && !showcase)) {
            throw new IllegalStateException("시연 프로필 조합을 확인하세요.");
        }
        String expected = demo ? "workhelper_demo" : "workhelper";
        Object database = entityManager.createNativeQuery("SELECT DATABASE()").getSingleResult();
        if (!expected.equals(database)) {
            throw new IllegalStateException("시연 데이터 대상 DB가 일치하지 않습니다.");
        }
        // 모든 자식 테이블은 직원과 부서를 참조한다. 일부만 채워진 DB도 덮어쓰지 않는다.
        if (departments.count() != 0 || employees.count() != 0) {
            log.info("기존 부서 또는 직원이 있어 시연 데이터 생성을 건너뜁니다.");
            return;
        }
        String adminPassword = password(demo ? "DEMO_ADMIN_PASSWORD" : "SHOWCASE_ADMIN_PASSWORD", demo);
        String employeePassword = demo ? null : password("SHOWCASE_EMPLOYEE_PASSWORD", false);
        if (adminPassword.equals(employeePassword)) {
            throw new IllegalStateException("관리자와 직원의 시연 비밀번호는 달라야 합니다.");
        }

        Department support = departments.save(new Department("경영지원팀", "총무 및 비품 관리"));
        Department dev = departments.save(new Department("개발팀", "업무 시스템 개발"));
        Department sales = departments.save(new Department("영업팀", "고객 관리 및 제안"));
        Department hr = departments.save(new Department("인사팀", "채용 및 교육"));

        Employee admin = new Employee("김지원", "admin@example.com", null, "팀장", support);
        admin.setRoles("ROLE_ADMIN,ROLE_EMPLOYEE");
        admin.register(encoder.encode(adminPassword));
        employees.save(admin);
        Employee first = new Employee("이서윤", "employee1@example.com", null, "사원", dev);
        if (employeePassword != null) {
            first.register(encoder.encode(employeePassword));
        }
        employees.save(first);
        Employee second = employees.save(new Employee("박현우", "employee2@example.com", null, "대리", sales));
        Employee third = employees.save(new Employee("최지민", "employee3@example.com", null, "사원", hr));

        notices.saveAll(List.of(
                new Notice(admin, "계정 등록 안내", demo
                        ? "사내 이메일과 이름을 입력하고 인증 메일을 확인해 주세요."
                        : "시연 계정은 담당자에게 문의해 주세요.", true),
                new Notice(admin, "휴가 신청 안내", "휴가 신청 후 내 신청 목록에서 승인 여부를 확인해 주세요.", true),
                new Notice(admin, "비품 신청 안내", "품목과 수량, 사용 목적을 작성해 주세요.", false),
                new Notice(admin, "회의실 이용 안내", "회의가 끝나면 사용한 장비를 제자리에 놓아 주세요.", false),
                new Notice(admin, "신입 직원 교육 안내", "교육 자료와 참석 일정은 인사팀에 문의해 주세요.", false)));
        samples.create(first, second, third);
    }

    private String password(String key, boolean demo) {
        String value = environment.getProperty(key, "");
        int minimum = demo ? 12 : 16;
        if (value.isBlank() || value.length() < minimum
                || value.getBytes(StandardCharsets.UTF_8).length > 72
                || (!demo && (value.length() > 20 || !value.equals(value.strip())))) {
            throw new IllegalStateException(key + (demo
                    ? "는 12자 이상, UTF-8 72바이트 이하로 설정하세요."
                    : "는 앞뒤 공백 없이 16~20자로 설정하세요."));
        }
        return value;
    }
}
