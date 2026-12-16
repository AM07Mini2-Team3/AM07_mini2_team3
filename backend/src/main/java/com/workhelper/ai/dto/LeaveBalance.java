package com.workhelper.ai.dto;

import java.math.BigDecimal;

public record LeaveBalance(
        BigDecimal totalLeave,
        BigDecimal usedLeave,
        BigDecimal remainingLeave
) {
}