package com.workhelper.runner;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.workhelper.entity.Employee;
import com.workhelper.repository.DepartmentRepository;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.NoticeRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;

class InitDataRunnerTest {
    private final MockEnvironment env = new MockEnvironment();
    private final EntityManager em = mock(EntityManager.class);
    private final DepartmentRepository departments = mock(DepartmentRepository.class);
    private final EmployeeRepository employees = mock(EmployeeRepository.class);
    private final NoticeRepository notices = mock(NoticeRepository.class);
    private final SampleRequestRunner samples = mock(SampleRequestRunner.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final InitDataRunner runner = new InitDataRunner(em, departments, employees, notices, samples, encoder, env);

    private void database(String name) {
        Query query = mock(Query.class);
        when(em.createNativeQuery("SELECT DATABASE()")).thenReturn(query);
        when(query.getSingleResult()).thenReturn(name);
    }

    private String randomPassword() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }

    @Test
    void prodAloneDoesNotRegisterRunners() {
        try (var context = new AnnotationConfigApplicationContext()) {
            context.getEnvironment().setActiveProfiles("prod");
            context.register(InitDataRunner.class, SampleRequestRunner.class);
            assertFalse(context.containsBeanDefinition("initDataRunner"));
            assertFalse(context.containsBeanDefinition("sampleRequestRunner"));
        }
    }

    @Test
    void showcaseRejectsWrongDatabaseAndMixedProfiles() {
        env.setActiveProfiles("prod", "showcase");
        database("workhelper_demo");
        assertThrows(IllegalStateException.class, () -> runner.run(null));
        env.setActiveProfiles("demo", "prod");
        assertThrows(IllegalStateException.class, () -> runner.run(null));
        verifyNoInteractions(departments, employees, notices, samples);
    }

    @Test
    void missingOrIdenticalSecretsStopBeforeSaving() {
        env.setActiveProfiles("prod", "showcase");
        database("workhelper");
        String password = randomPassword();
        env.setProperty("SHOWCASE_ADMIN_PASSWORD", password);
        assertThrows(IllegalStateException.class, () -> runner.run(null));
        env.setProperty("SHOWCASE_EMPLOYEE_PASSWORD", password);
        assertThrows(IllegalStateException.class, () -> runner.run(null));
        verify(departments, never()).save(any());
        verifyNoInteractions(encoder, notices, samples);
    }

    @Test
    void showcaseRegistersTwoAccountsOnce() {
        env.setActiveProfiles("prod", "showcase");
        database("workhelper");
        env.setProperty("SHOWCASE_ADMIN_PASSWORD", randomPassword());
        env.setProperty("SHOWCASE_EMPLOYEE_PASSWORD", randomPassword());
        when(departments.count()).thenReturn(0L, 4L);
        when(departments.save(any())).thenAnswer(i -> i.getArgument(0));
        when(encoder.encode(anyString())).thenReturn("encoded");
        List<Employee> saved = new ArrayList<>();
        when(employees.save(any(Employee.class))).thenAnswer(i -> {
            Employee employee = i.getArgument(0);
            saved.add(employee);
            return employee;
        });
        runner.run(null);
        runner.run(null);
        assertEquals(4, saved.size());
        assertEquals(List.of("admin@example.com", "employee1@example.com"),
                saved.stream().filter(Employee::isRegistered).map(Employee::getEmail).toList());
        verify(samples).create(saved.get(1), saved.get(2), saved.get(3));
        verify(encoder, times(2)).encode(anyString());
    }
}
