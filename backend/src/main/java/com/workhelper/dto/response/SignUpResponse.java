package com.workhelper.dto.response;

public record SignUpResponse(
        Long id,
        String email,
        String name
) {
}