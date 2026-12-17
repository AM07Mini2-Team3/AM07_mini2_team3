package com.workhelper.dto.common;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/** 목록 데이터와 클라이언트 페이징에 필요한 정보를 반환합니다. */
public record PageResponse<T>(List<T> content, long totalElements, int totalPages, int number, int size) {

	/** 변환 없이 Spring Data 페이지를 공통 응답 형태로 만듭니다. */
	public static <T> PageResponse<T> from(Page<T> page) {
		return from(page, Function.identity());
	}

	/** 페이지 내용을 지정한 응답 DTO로 변환해 공통 페이징 형태로 만듭니다. */
	public static <S, T> PageResponse<T> from(Page<S> page, Function<S, T> mapper) {
		return new PageResponse<>(
				page.getContent().stream().map(mapper).toList(),
				page.getTotalElements(),
				page.getTotalPages(),
				page.getNumber(),
				page.getSize());
	}
}
