package com.workhelper.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Locale;

public record SignUpRequest(

        @NotBlank(message = "이메일을 입력해 주세요.")
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        @Size(max = 254, message = "이메일은 254자 이하여야 합니다.")
        String email,

        @NotBlank(message = "이름을 입력해 주세요.")
        @Size(max = 100, message = "이름은 100자 이하여야 합니다.")
        String name,

        @NotBlank(message = "인증 코드를 입력해 주세요.")
        @Pattern(
                regexp = "^\\d{6}$",
                message = "인증 코드는 숫자 6자리여야 합니다."
        )
        String verificationCode,

        @NotBlank(message = "비밀번호를 입력해 주세요.")
        @Size(min = 8, max = 20, message = "비밀번호는 8~20자여야 합니다.")
        @Pattern(
                regexp = "(?s)^(?=.*[a-zA-Z])(?=.*[0-9]).+$",
                message = "비밀번호에는 영문과 숫자가 포함되어야 합니다."
        )
        String password,

        @NotBlank(message = "비밀번호 확인을 입력해 주세요.")
        String passwordConfirm

) {

    public SignUpRequest {
        if (email != null) {
            email = email.trim().toLowerCase(Locale.ROOT);
        }

        if (name != null) {
            name = name.trim();
        }
    }
}