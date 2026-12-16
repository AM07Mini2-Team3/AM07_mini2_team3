package com.workhelper.ai.tool;

import com.workhelper.ai.dto.LeaveBalance;
import com.workhelper.ai.dto.LeaveRequestInfo;
import com.workhelper.ai.dto.SupplyRequestInfo;
import com.workhelper.entity.Employee;
import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.LeaveType;
import com.workhelper.entity.RequestStatus;
import com.workhelper.entity.SupplyRequest;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.SupplyRequestRepository;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ToolContext;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class MyWorkToolsTest {

    private final EmployeeRepository employeeRepository =
            mock(EmployeeRepository.class);

    private final LeaveRequestRepository leaveRequestRepository =
            mock(LeaveRequestRepository.class);

    private final SupplyRequestRepository supplyRequestRepository =
            mock(SupplyRequestRepository.class);

    private final MyWorkTools myWorkTools = new MyWorkTools(
            employeeRepository,
            leaveRequestRepository,
            supplyRequestRepository
    );

    private ToolContext createContext(Long employeeId) {

        return new ToolContext(Map.of("employeeId", employeeId));
    }

    @Test
    // 정상 조회 테스트
    void getMyLeaveBalanceSuccess() {

        Employee employee = mock(Employee.class);

        when(employee.getTotalLeave())
                .thenReturn(new BigDecimal("15.0"));

        when(employee.getUsedLeave())
                .thenReturn(new BigDecimal("5.5"));

        when(employee.getRemainingLeave())
                .thenReturn(new BigDecimal("9.5"));

        when(employeeRepository.findById(1L))
                .thenReturn(Optional.of(employee));

        LeaveBalance result =
                myWorkTools.getMyLeaveBalance(createContext(1L));

        assertEquals(new BigDecimal("15.0"), result.totalLeave());
        assertEquals(new BigDecimal("5.5"), result.usedLeave());
        assertEquals(new BigDecimal("9.5"), result.remainingLeave());

        verify(employeeRepository).findById(1L);
        verifyNoMoreInteractions(employeeRepository);

        verifyNoInteractions(
                leaveRequestRepository,
                supplyRequestRepository
        );
    }

    @Test
    // 직원 미존재 테스트
    void getMyLeaveBalanceEmployeeNotFound() {

        when(employeeRepository.findById(1L))
                .thenReturn(Optional.empty());

        assertThrows(
                IllegalStateException.class,
                () -> myWorkTools.getMyLeaveBalance(createContext(1L))
        );

        verify(employeeRepository).findById(1L);
    }

    @Test
    // 정상 조회 및 DTO 변환 테스트
    void getMyLeaveRequestsSuccess() {

        LeaveRequest request = mock(LeaveRequest.class);

        when(request.getId()).thenReturn(10L);
        when(request.getLeaveType()).thenReturn(LeaveType.HALF);

        when(request.getStartDate())
                .thenReturn(LocalDate.of(2026, 12, 18));

        when(request.getEndDate())
                .thenReturn(LocalDate.of(2026, 12, 18));

        when(request.getDays())
                .thenReturn(new BigDecimal("0.5"));

        when(request.getStatus())
                .thenReturn(RequestStatus.APPROVED);

        when(request.getRejectReason()).thenReturn(null);

        when(leaveRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(request));

        List<LeaveRequestInfo> result =
                myWorkTools.getMyLeaveRequests(createContext(1L));

        assertEquals(1, result.size());

        LeaveRequestInfo info = result.get(0);

        assertEquals(10L, info.requestId());
        assertEquals("HALF", info.leaveType());
        assertEquals(LocalDate.of(2026, 12, 18), info.startDate());
        assertEquals(LocalDate.of(2026, 12, 18), info.endDate());
        assertEquals(new BigDecimal("0.5"), info.days());
        assertEquals("APPROVED", info.status());
        assertNull(info.rejectionReason());

        verify(leaveRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L);

        verifyNoMoreInteractions(leaveRequestRepository);

        verifyNoInteractions(
                employeeRepository,
                supplyRequestRepository
        );
    }

    @Test
    // 휴가 신청 내역 없음 테스트
    void getMyLeaveRequestsEmpty() {

        when(leaveRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());

        List<LeaveRequestInfo> result =
                myWorkTools.getMyLeaveRequests(createContext(1L));

        assertTrue(result.isEmpty());

        verify(leaveRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L);
    }

    @Test
    // 정상 조회 및 날짜 변환 테스트
    void getMySupplyRequestsSuccess() {

        SupplyRequest request = mock(SupplyRequest.class);

        when(request.getId()).thenReturn(20L);
        when(request.getItemName()).thenReturn("키보드");
        when(request.getQuantity()).thenReturn(1);
        when(request.getReason()).thenReturn("기존 장비 고장");

        when(request.getCreatedAt())
                .thenReturn(LocalDateTime.of(2026, 12, 16, 10, 30));

        when(request.getStatus())
                .thenReturn(RequestStatus.REJECTED);

        when(request.getRejectReason())
                .thenReturn("재고 부족");

        when(supplyRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(request));

        List<SupplyRequestInfo> result =
                myWorkTools.getMySupplyRequests(createContext(1L));

        assertEquals(1, result.size());

        SupplyRequestInfo info = result.get(0);

        assertEquals(20L, info.requestId());
        assertEquals("키보드", info.itemName());
        assertEquals(1, info.quantity());
        assertEquals("기존 장비 고장", info.reason());
        assertEquals(LocalDate.of(2026, 12, 16), info.requestDate());
        assertEquals("REJECTED", info.status());
        assertEquals("재고 부족", info.rejectionReason());

        verify(supplyRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L);

        verifyNoMoreInteractions(supplyRequestRepository);

        verifyNoInteractions(
                employeeRepository,
                leaveRequestRepository
        );
    }

    @Test
    // 비품 신청 내역 없음 테스트
    void getMySupplyRequestsEmpty() {

        when(supplyRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());

        List<SupplyRequestInfo> result =
                myWorkTools.getMySupplyRequests(createContext(1L));

        assertTrue(result.isEmpty());

        verify(supplyRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L);
    }

    // 직원 ID 검증 테스트
    private void assertInvalidContext(ToolContext context) {

        assertThrows(
                IllegalArgumentException.class,
                () -> myWorkTools.getMyLeaveBalance(context)
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> myWorkTools.getMyLeaveRequests(context)
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> myWorkTools.getMySupplyRequests(context)
        );

        verifyNoInteractions(
                employeeRepository,
                leaveRequestRepository,
                supplyRequestRepository
        );
    }

    @Test
    void rejectNullToolContext() {

        assertInvalidContext(null);
    }

    @Test
    void rejectMissingEmployeeId() {

        ToolContext context = new ToolContext(Map.of());

        assertInvalidContext(context);
    }

    @Test
    void rejectInvalidEmployeeIdType() {

        ToolContext context =
                new ToolContext(Map.of("employeeId", "1"));

        assertInvalidContext(context);
    }

    @Test
    void rejectNonPositiveEmployeeId() {

        assertInvalidContext(createContext(0L));
        assertInvalidContext(createContext(-1L));
    }

    @Test
    // 서로 다른 직원 ID 전달 테스트
    void useEmployeeIdFromToolContext() {

        when(leaveRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());

        when(leaveRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(2L))
                .thenReturn(List.of());

        when(supplyRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());

        when(supplyRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(2L))
                .thenReturn(List.of());

        myWorkTools.getMyLeaveRequests(createContext(1L));
        myWorkTools.getMyLeaveRequests(createContext(2L));

        myWorkTools.getMySupplyRequests(createContext(1L));
        myWorkTools.getMySupplyRequests(createContext(2L));

        verify(leaveRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L);

        verify(leaveRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(2L);

        verify(supplyRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(1L);

        verify(supplyRequestRepository)
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(2L);

        verifyNoMoreInteractions(
                leaveRequestRepository,
                supplyRequestRepository
        );

        verifyNoInteractions(employeeRepository);
    }
}