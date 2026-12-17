package com.workhelper.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.workhelper.entity.RequestStatus;
import com.workhelper.exception.GlobalExceptionHandler;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.SupplyRequestRepository;
import com.workhelper.service.AdminRequestService;

class AdminControllerSortTest {

	private LeaveRequestRepository leaveRequestRepository;
	private SupplyRequestRepository supplyRequestRepository;
	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		EmployeeRepository employeeRepository = mock(EmployeeRepository.class);
		leaveRequestRepository = mock(LeaveRequestRepository.class);
		supplyRequestRepository = mock(SupplyRequestRepository.class);
		AdminRequestService service = new AdminRequestService(
				employeeRepository, leaveRequestRepository, supplyRequestRepository);
		mockMvc = MockMvcBuilders
				.standaloneSetup(new AdminController(service))
				.setControllerAdvice(new GlobalExceptionHandler())
				.build();
	}

	@Test
	void defaultsToNewestFirstAndAddsStableIdTieBreaker() throws Exception {
		PageRequest pageable = PageRequest.of(0, 10,
				Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.ASC, "id")));
		when(leaveRequestRepository.findAllByStatusWithEmployee(RequestStatus.PENDING, pageable))
				.thenReturn(new PageImpl<>(List.of()));

		mockMvc.perform(get("/api/admin/leaves"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.success").value(true));

		verify(leaveRequestRepository).findAllByStatusWithEmployee(RequestStatus.PENDING, pageable);
	}

	@Test
	void acceptsAllowedLeaveSortAndAddsStableIdTieBreaker() throws Exception {
		PageRequest pageable = PageRequest.of(1, 25,
				Sort.by(Sort.Direction.ASC, "startDate").and(Sort.by(Sort.Direction.ASC, "id")));
		when(leaveRequestRepository.findAllByStatusWithEmployee(RequestStatus.APPROVED, pageable))
				.thenReturn(new PageImpl<>(List.of()));

		mockMvc.perform(get("/api/admin/leaves")
						.param("status", "APPROVED")
						.param("page", "1")
						.param("size", "25")
						.param("sort", "startDate,asc"))
				.andExpect(status().isOk());

		verify(leaveRequestRepository).findAllByStatusWithEmployee(RequestStatus.APPROVED, pageable);
	}

	@Test
	void acceptsCreatedAtForSupplyListsAndRejectsLeaveOnlySortFields() throws Exception {
		PageRequest pageable = PageRequest.of(0, 10,
				Sort.by(Sort.Direction.ASC, "createdAt").and(Sort.by(Sort.Direction.ASC, "id")));
		PageRequest defaultPageable = PageRequest.of(0, 10,
				Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.ASC, "id")));
		when(supplyRequestRepository.findAllByStatusWithEmployee(RequestStatus.PENDING, pageable))
				.thenReturn(new PageImpl<>(List.of()));
		when(supplyRequestRepository.findAllByStatusWithEmployee(RequestStatus.PENDING, defaultPageable))
				.thenReturn(new PageImpl<>(List.of()));

		mockMvc.perform(get("/api/admin/supplies"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.success").value(true));
		mockMvc.perform(get("/api/admin/supplies").param("sort", "createdAt,asc"))
				.andExpect(status().isOk());
		mockMvc.perform(get("/api/admin/supplies").param("sort", "startDate,asc"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.error.code").value("INVALID_INPUT"));

		verify(supplyRequestRepository).findAllByStatusWithEmployee(RequestStatus.PENDING, pageable);
		verify(supplyRequestRepository).findAllByStatusWithEmployee(RequestStatus.PENDING, defaultPageable);
	}

	@Test
	void rejectsMalformedDirectionAndUnapprovedSortFieldWithBadRequest() throws Exception {
		for (String sort : List.of(
				"nope,asc",
				"createdAt,sideways",
				"employee.password,asc")) {
			mockMvc.perform(get("/api/admin/leaves").param("sort", sort))
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.success").value(false))
					.andExpect(jsonPath("$.error.code").value("INVALID_INPUT"));
		}

		verifyNoInteractions(leaveRequestRepository);
	}

	@Test
	void rejectsExplicitlyEmptySortForBothLists() throws Exception {
		mockMvc.perform(get("/api/admin/leaves").param("sort", ""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.error.code").value("INVALID_INPUT"));
		mockMvc.perform(get("/api/admin/supplies").param("sort", ""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.error.code").value("INVALID_INPUT"));

		verifyNoInteractions(leaveRequestRepository, supplyRequestRepository);
	}
}
