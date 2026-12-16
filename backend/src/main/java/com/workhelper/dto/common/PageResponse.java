package com.workhelper.dto.common;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

public record PageResponse<T>(List<T> content, long totalElements, int totalPages, int number, int size) {

	public static <T> PageResponse<T> from(Page<T> page) {
		return from(page, Function.identity());
	}

	public static <S, T> PageResponse<T> from(Page<S> page, Function<S, T> mapper) {
		return new PageResponse<>(
				page.getContent().stream().map(mapper).toList(),
				page.getTotalElements(),
				page.getTotalPages(),
				page.getNumber(),
				page.getSize());
	}
}
