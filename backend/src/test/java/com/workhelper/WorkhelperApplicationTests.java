package com.workhelper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.ai.vectorstore.pgvector.autoconfigure.PgVectorStoreProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.ai.repository.DocumentRevisionRepository;
import com.workhelper.entity.SignupVerification;
import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.LeaveType;
import com.workhelper.entity.Notice;
import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;
import com.workhelper.exception.BusinessException;
import com.workhelper.repository.SignupVerificationRepository;
import com.workhelper.repository.DepartmentRepository;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.NoticeRepository;
import com.workhelper.repository.SupplyRequestRepository;

/** 두 데이터베이스 연결과 직원·부서 Repository 동작을 통합 검증합니다. */
@SpringBootTest
class WorkhelperApplicationTests {

	@Autowired
	@Qualifier("jdbcTemplate")
	private JdbcTemplate mariaDbJdbcTemplate;

	@Autowired
	@Qualifier("vectorJdbcTemplate")
	private JdbcTemplate vectorJdbcTemplate;

	@Autowired
	private DepartmentRepository departmentRepository;

	@Autowired
	private EmployeeRepository employeeRepository;

	@Autowired
	private SignupVerificationRepository signupVerificationRepository;

	@Autowired
	private LeaveRequestRepository leaveRequestRepository;

	@Autowired
	private SupplyRequestRepository supplyRequestRepository;

	@Autowired
	private NoticeRepository noticeRepository;

	// 같은 연결에서만 보이는 임시 테이블을 사용한다. 실제 규정 데이터와 임베딩 API는 사용하지 않는다.
	@Test
	void listAndRevisionUseTheSameDocumentKey() {
		var manager = new DataSourceTransactionManager(
				vectorJdbcTemplate.getDataSource());
		new TransactionTemplate(manager).executeWithoutResult(status -> {
			vectorJdbcTemplate.execute("CREATE TEMP TABLE test_document_chunks (id int, metadata jsonb) ON COMMIT DROP");
			var properties = new PgVectorStoreProperties();
			properties.setInitializeSchema(true);
			properties.setSchemaName("pg_temp");
			properties.setTableName("test_document_chunks");
			var documents = new DocumentRevisionRepository(vectorJdbcTemplate, properties);
			documents.afterSingletonsInstantiated();
			assertTrue(documents.findAll().isEmpty());
			vectorJdbcTemplate.update("""
					INSERT INTO pg_temp.test_document_chunks VALUES
					(2, '{"collection":"regulation","source":"규정.md"}'),
					(1, '{"collection":"regulation","source":"규정.md"}'),
					(3, '{"collection":"welfare","source":"규정.md"}')
					""");
			var list = documents.findAll();
			assertEquals(2, list.size());
			assertEquals(2L, list.get(0).chunkCount());
			assertEquals(1L, list.get(1).chunkCount());
			for (var doc : list) {
				assertEquals(doc.revision(), documents.revision(doc.collection(), doc.source()));
				assertTrue(doc.revision().matches("[0-9a-f]{64}"));
			}
			properties.setInitializeSchema(false);
			var managed = new DocumentRevisionRepository(vectorJdbcTemplate, properties);
			managed.afterSingletonsInstantiated();
			assertEquals(list, managed.findAll());
			assertEquals("none", managed.revision("regulation", "missing.md"));
			vectorJdbcTemplate.update("DELETE FROM pg_temp.test_document_chunks WHERE id IN (1, 2)");
			managed.markDeleted("regulation", "규정.md");
			String first = documents.revision("regulation", "규정.md");
			assertTrue(first.startsWith("deleted:"));
			assertEquals(list.get(1).revision(), documents.revision("welfare", "규정.md"));
			assertEquals(1, documents.findAll().size());
			documents.markDeleted("regulation", "규정.md");
			assertFalse(first.equals(documents.revision("regulation", "규정.md")));
			status.setRollbackOnly();
		});
	}

	@Test
	@Transactional
	void connectsToBothDatabasesAndPersistsEmployee() {
		String mariaDbVersion = mariaDbJdbcTemplate.queryForObject("SELECT VERSION()", String.class);
		String postgresVersion = vectorJdbcTemplate.queryForObject("SELECT version()", String.class);

		assertNotNull(mariaDbVersion);
		assertTrue(mariaDbVersion.contains("MariaDB"));
		assertNotNull(postgresVersion);
		assertTrue(postgresVersion.toLowerCase(Locale.ROOT).contains("postgresql"));

		String suffix = UUID.randomUUID().toString();
		Department department = departmentRepository.save(new Department("Test " + suffix, "Repository test"));
		Employee employee = employeeRepository.save(
				new Employee("Test Employee", "TEST-" + suffix + "@example.com", null, "Tester", department));

		assertEquals("test-" + suffix + "@example.com", employee.getEmail());
		assertEquals("ROLE_EMPLOYEE", employee.getRoles());
		assertEquals(new BigDecimal("15.0"), employee.getTotalLeave());
		assertFalse(employee.isRegistered());
		employee.useLeave(new BigDecimal("1.5"));
		assertEquals(new BigDecimal("13.5"), employee.getRemainingLeave());

		Employee registrationCandidate = new Employee(
				"Registration Test", "registration-" + suffix + "@example.com", null, null, department);
		registrationCandidate.register("encoded-password");
		assertTrue(registrationCandidate.isRegistered());
		assertNotNull(registrationCandidate.getRegisteredAt());
		assertEquals(employee.getId(),
				employeeRepository.findByEmailIgnoreCase("TEST-" + suffix + "@EXAMPLE.COM")
						.orElseThrow()
						.getId());
		Page<Employee> employees = employeeRepository.findAllByDepartment_Id(department.getId(), PageRequest.of(0, 10));
		assertEquals(1, employees.getTotalElements());
		assertEquals(employee.getId(), employees.getContent().get(0).getId());

		LocalDateTime now = LocalDateTime.now();

		SignupVerification verification = signupVerificationRepository.save(
				new SignupVerification(
						employee,
						"a".repeat(64),
						now,
						now.plusMinutes(10)
				)
		);

		assertEquals(employee.getId(),
				signupVerificationRepository.findByEmployeeId(employee.getId())
						.orElseThrow()
						.getEmployeeId());

		assertTrue(verification.isUsableAt(now, 5));

		LeaveRequest leaveRequest = leaveRequestRepository.save(new LeaveRequest(
				employee,
				LeaveType.SICK,
				LocalDate.now(),
				LocalDate.now(),
				BigDecimal.ZERO.setScale(1),
				"Medical leave"));
				
		assertEquals(1, leaveRequestRepository.findByEmployeeIdAndStatus(
				employee.getId(), RequestStatus.PENDING, PageRequest.of(0, 10)).getTotalElements());
		leaveRequest.approve();
		assertEquals(RequestStatus.APPROVED, leaveRequest.getStatus());
		assertThrows(BusinessException.class, leaveRequest::cancel);

		SupplyRequest supplyRequest = supplyRequestRepository.save(
				new SupplyRequest(employee, "Keyboard", 2, "Replacement"));
		supplyRequest.reject("Not required");
		assertEquals(RequestStatus.REJECTED, supplyRequest.getStatus());

		Notice notice = noticeRepository.save(new Notice(employee, "Test notice", "Notice content", true));
		assertEquals(employee.getId(), noticeRepository.findById(notice.getId()).orElseThrow()
				.getAuthor().getId());
	}

	@Test
	@Transactional
	void checksInclusiveLeaveOverlapForActiveStatuses() {
		String suffix = UUID.randomUUID().toString();
		Department department = departmentRepository.save(new Department("Overlap " + suffix, "Repository test"));
		Employee employee = employeeRepository.save(
				new Employee("Overlap Test", "overlap-" + suffix + "@example.com", null, "Tester", department));
		LocalDate base = LocalDate.now().plusDays(10);

		LeaveRequest pending = leaveRequestRepository.saveAndFlush(new LeaveRequest(
				employee, LeaveType.ANNUAL, base, base.plusDays(2), BigDecimal.valueOf(3), null));
		LeaveRequest approved = leaveRequestRepository.saveAndFlush(new LeaveRequest(
				employee, LeaveType.ANNUAL, base.plusDays(10), base.plusDays(12), BigDecimal.valueOf(3), null));
		approved.approve();
		LeaveRequest rejected = leaveRequestRepository.saveAndFlush(new LeaveRequest(
				employee, LeaveType.ANNUAL, base.plusDays(20), base.plusDays(22), BigDecimal.valueOf(3), null));
		rejected.reject("Not approved");
		LeaveRequest canceled = leaveRequestRepository.saveAndFlush(new LeaveRequest(
				employee, LeaveType.ANNUAL, base.plusDays(30), base.plusDays(32), BigDecimal.valueOf(3), null));
		canceled.cancel();

		List<RequestStatus> activeStatuses = List.of(RequestStatus.PENDING, RequestStatus.APPROVED);
		assertTrue(leaveRequestRepository
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(), activeStatuses, base.plusDays(4), base.plusDays(2)));
		assertTrue(leaveRequestRepository
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(), activeStatuses, base.plusDays(14), base.plusDays(12)));
		assertFalse(leaveRequestRepository
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(), activeStatuses, base.plusDays(9), base.plusDays(3)));
		assertFalse(leaveRequestRepository
				.existsByEmployeeIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(), activeStatuses, base.plusDays(22), base.plusDays(20)));

		assertTrue(leaveRequestRepository
				.existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(), RequestStatus.APPROVED, pending.getId(),
						base.plusDays(12), base.plusDays(2)));
		assertFalse(leaveRequestRepository
				.existsByEmployeeIdAndStatusAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
						employee.getId(), RequestStatus.APPROVED, approved.getId(),
						base.plusDays(12), base.plusDays(10)));
	}
}
