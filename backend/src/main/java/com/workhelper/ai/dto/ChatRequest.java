package com.workhelper.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatRequest(

        @NotBlank(message = "질문을 입력해 주세요.")
        @Size(max = 500, message = "질문은 최대 500자까지 입력할 수 있습니다.")
        String message

) {
}