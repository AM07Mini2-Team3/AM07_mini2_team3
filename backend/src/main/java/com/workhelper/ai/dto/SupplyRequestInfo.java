package com.workhelper.ai.dto;

import java.time.LocalDate;

public record SupplyRequestInfo(
        Long requestId,
        String itemName,
        int quantity,
        LocalDate requestDate,
        String status,
        String rejectionReason
) {
}