package com.workhelper.service;

import com.workhelper.dto.LeaveRequestCreateRequest;
import com.workhelper.exception.BusinessException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static com.workhelper.entity.LeaveType.*;
import static com.workhelper.entity.RequestStatus.*;
import static com.workhelper.exception.ErrorCode.*;
import static org.junit.jupiter.api.Assertions.*;

class DemoLeaveBalanceTest {
    private final DemoWorkspace demo = new DemoWorkspace();
    private final LocalDate monday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));

    @Test void pendingLeaveBlocksOverlapButDoesNotReserveDays() {
        var full = demo.addLeave(new LeaveRequestCreateRequest(ANNUAL, monday, monday.plusDays(18), "15일"));
        assertEquals(0, BigDecimal.valueOf(15).compareTo(demo.me().remainingLeave()));
        var overlap = new LeaveRequestCreateRequest(HALF, monday, monday, "중복");
        assertEquals(OVERLAPPING_LEAVE_REQUEST,
                assertThrows(BusinessException.class, () -> demo.addLeave(overlap)).getErrorCode());

        var later = monday.plusWeeks(3);
        var extra = demo.addLeave(new LeaveRequestCreateRequest(ANNUAL, later, later, "1일"));
        demo.decide("leaves", full.id(), APPROVED, null);
        assertEquals(0, demo.me().remainingLeave().signum());
        assertEquals(INSUFFICIENT_LEAVE, assertThrows(BusinessException.class,
                () -> demo.decide("leaves", extra.id(), APPROVED, null)).getErrorCode());
        assertEquals(PENDING, demo.leave(extra.id()).status());
        assertEquals(0, demo.me().remainingLeave().signum());
        demo.decide("leaves", extra.id(), REJECTED, "잔여 연차 부족");
        assertEquals(INSUFFICIENT_LEAVE, assertThrows(BusinessException.class,
                () -> demo.addLeave(new LeaveRequestCreateRequest(HALF, later, later, "반차"))).getErrorCode());
        var sick = demo.addLeave(new LeaveRequestCreateRequest(SICK, later, later, "병가"));
        demo.decide("leaves", sick.id(), APPROVED, null);
        assertEquals(0, demo.me().remainingLeave().signum());
    }

    @Test void onlyApprovedPersonalLeaveChangesTheBalance() {
        demo.decide("leaves", 1L, APPROVED, null);
        var half = new LeaveRequestCreateRequest(HALF, monday, monday, "반차");
        var item = demo.addLeave(half);
        demo.decide("leaves", item.id(), APPROVED, null);
        assertEquals(0, new BigDecimal("14.5").compareTo(demo.me().remainingLeave()));
        assertEquals(OVERLAPPING_LEAVE_REQUEST,
                assertThrows(BusinessException.class, () -> demo.addLeave(half)).getErrorCode());
    }
}
