package com.workhelper.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SupplyRequestCreateRequest(
		@NotBlank @Size(max = 50) String itemName,
		@Min(1) @Max(10) int quantity,
		@Size(max = 200) String reason) {
}
