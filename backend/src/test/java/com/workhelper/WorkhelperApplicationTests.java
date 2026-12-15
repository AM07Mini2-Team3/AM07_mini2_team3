package com.workhelper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.entity.Department;
import com.workhelper.entity.Employee;
import com.workhelper.repository.DepartmentRepository;
import com.workhelper.repository.EmployeeRepository;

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
		assertEquals(employee.getId(),
				employeeRepository.findByEmailIgnoreCase("TEST-" + suffix + "@EXAMPLE.COM")
						.orElseThrow()
						.getId());
		List<Employee> employees = employeeRepository.findAllByDepartment_Id(department.getId());
		assertEquals(1, employees.size());
		assertEquals(employee.getId(), employees.get(0).getId());
	}
}
