package com.workhelper.dto.response;

public record LoginResponse(

        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresIn,
        EmployeeInfo employee

) {

    public record EmployeeInfo(

            Long id,
            String email,
            String name,
            String role,
            String departmentName

    ) {
    }
}