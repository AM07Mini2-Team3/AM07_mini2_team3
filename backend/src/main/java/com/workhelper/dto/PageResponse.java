package com.workhelper.dto;

import java.util.List;
import org.springframework.data.domain.Page;

/** Page 엔티티를 API 응답용 페이징 데이터로 변환합니다. */
public record PageResponse<T>(
        List<T> content,
        long totalElements,
        int totalPages,
        int number,
        int size
) {
    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.getNumber(),
                page.getSize()
        );
    }
}
