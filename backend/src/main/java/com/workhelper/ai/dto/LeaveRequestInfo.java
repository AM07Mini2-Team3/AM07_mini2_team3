package com.workhelper.ai.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record LeaveRequestInfo(
        Long requestId,
        String leaveType,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal days,
        String status,
        String rejectionReason
) {
}