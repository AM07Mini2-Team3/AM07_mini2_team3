package com.workhelper.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 공지 등록 및 수정 요청 DTO입니다. */
public record NoticeRequest(
        @NotBlank(message = "공지 제목을 입력해 주세요.")
        @Size(max = 100, message = "공지 제목은 최대 100자까지 입력할 수 있습니다.")
        String title,

        @NotBlank(message = "공지 내용을 입력해 주세요.")
        String content,

        @NotNull(message = "상단 고정 여부를 선택해 주세요.")
        Boolean pinned
) {
}
