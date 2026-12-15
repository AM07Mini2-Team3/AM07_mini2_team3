package com.workhelper.ai.dto;

import java.time.LocalDate;

public record SupplyRequestInfo(
        Long requestId,
        String itemName,
        int quantity,
        String reason,
        LocalDate requestDate,
        String status,
        String rejectionReason
) {
}