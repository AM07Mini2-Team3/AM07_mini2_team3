package com.workhelper.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.exception.GlobalExceptionHandler;
import com.workhelper.service.AdminRequestService;

class AdminControllerLeaveOverlapTest {

	private AdminRequestService adminRequestService;
	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		adminRequestService = mock(AdminRequestService.class);
		mockMvc = MockMvcBuilders
				.standaloneSetup(new AdminController(adminRequestService))
				.setControllerAdvice(new GlobalExceptionHandler())
				.build();
	}

	@Test
	void returnsConflictCodeAndMessageWhenApprovalOverlaps() throws Exception {
		when(adminRequestService.approveLeave(4L))
				.thenThrow(new BusinessException(ErrorCode.OVERLAPPING_LEAVE_REQUEST));

		mockMvc.perform(patch("/api/admin/leaves/4/approve"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.success").value(false))
				.andExpect(jsonPath("$.error.code").value("OVERLAPPING_LEAVE_REQUEST"))
				.andExpect(jsonPath("$.error.message")
						.value(ErrorCode.OVERLAPPING_LEAVE_REQUEST.getMessage()));
	}
}
