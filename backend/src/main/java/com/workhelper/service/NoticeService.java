package com.workhelper.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.workhelper.dto.request.NoticeRequest;
import com.workhelper.dto.response.NoticeResponse;
import com.workhelper.entity.Employee;
import com.workhelper.entity.Notice;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.NoticeRepository;

/** 공지사항 등록, 조회, 수정, 삭제를 처리합니다. */
@Service
@Transactional(readOnly = true)
public class NoticeService {

    private final NoticeRepository noticeRepository;
    private final EmployeeRepository employeeRepository;

    public NoticeService(NoticeRepository noticeRepository, EmployeeRepository employeeRepository) {
        this.noticeRepository = noticeRepository;
        this.employeeRepository = employeeRepository;
    }

    public Page<NoticeResponse> getNotices(Pageable pageable) {
        return noticeRepository.findAllByOrderByPinnedDescCreatedAtDesc(pageable)
                .map(NoticeResponse::from);
    }

    public NoticeResponse getNotice(Long noticeId) {
        return NoticeResponse.from(findNotice(noticeId));
    }

    @Transactional
    public NoticeResponse createNotice(Long authorId, NoticeRequest request) {
        Employee author = employeeRepository.findById(authorId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));

        Notice notice = new Notice(author, request.title(), request.content(), request.pinned());
        return NoticeResponse.from(noticeRepository.save(notice));
    }

    @Transactional
    public NoticeResponse updateNotice(Long noticeId, NoticeRequest request) {
        Notice notice = findNotice(noticeId);
        notice.update(request.title(), request.content(), request.pinned());
        return NoticeResponse.from(notice);
    }

    @Transactional
    public void deleteNotice(Long noticeId) {
        Notice notice = findNotice(noticeId);
        noticeRepository.delete(notice);
    }

    private Notice findNotice(Long noticeId) {
        return noticeRepository.findById(noticeId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
    }
}
