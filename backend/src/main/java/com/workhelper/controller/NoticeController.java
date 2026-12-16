package com.workhelper.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.workhelper.dto.ApiResponse;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.dto.PageResponse;
import com.workhelper.dto.request.NoticeRequest;
import com.workhelper.dto.response.NoticeResponse;
import com.workhelper.service.NoticeService;

import jakarta.validation.Valid;

/** 공지사항 API 컨트롤러입니다. */
@RestController
@RequestMapping("/api/notices")
@Validated
public class NoticeController {

    private final NoticeService noticeService;

    public NoticeController(NoticeService noticeService) {
        this.noticeService = noticeService;
    }

    /** 공지 목록을 고정 공지 우선으로 페이징 조회합니다. */
    @GetMapping
    public ApiResponse<PageResponse<NoticeResponse>> getNotices(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        if (page < 0 || size < 1 || size > 50) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Pageable pageable = PageRequest.of(page, size);
        Page<NoticeResponse> result = noticeService.getNotices(pageable);
        return ApiResponse.success(PageResponse.from(result));
    }

    /** 공지 상세를 조회합니다. */
    @GetMapping("/{noticeId}")
    public ApiResponse<NoticeResponse> getNotice(@PathVariable Long noticeId) {
        return ApiResponse.success(noticeService.getNotice(noticeId));
    }

    /** 공지를 등록합니다. 로그인 인증의 name 값은 직원 ID(sub)여야 합니다. */
    @PostMapping
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<NoticeResponse> createNotice(
            @Valid @RequestBody NoticeRequest request,
            Authentication authentication
    ) {
        Long authorId = extractEmployeeId(authentication);
        return ApiResponse.success(noticeService.createNotice(authorId, request));
    }

    /** 공지를 수정합니다. */
    @PutMapping("/{noticeId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<NoticeResponse> updateNotice(
            @PathVariable Long noticeId,
            @Valid @RequestBody NoticeRequest request
    ) {
        return ApiResponse.success(noticeService.updateNotice(noticeId, request));
    }

    /** 공지를 삭제합니다. */
    @DeleteMapping("/{noticeId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deleteNotice(@PathVariable Long noticeId) {
        noticeService.deleteNotice(noticeId);
        return ApiResponse.successMessage("공지가 삭제되었습니다.");
    }

    private Long extractEmployeeId(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new IllegalStateException("인증 정보에서 직원 ID를 확인할 수 없습니다.");
        }
        try {
            return Long.valueOf(authentication.getName());
        } catch (NumberFormatException exception) {
            throw new IllegalStateException("인증 정보의 name 값은 직원 ID여야 합니다.");
        }
    }
}
