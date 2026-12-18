package com.workhelper.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record TokenRefreshRequest(

        @NotBlank(message = "Refresh Token을 입력해 주세요.")
        @Pattern(
                regexp = "^(?:demo[.])?[A-Za-z0-9_-]{43}$",
                message = "올바른 토큰 형식이 아닙니다."
        )
        String refreshToken

) {
}