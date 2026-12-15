package com.workhelper.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.workhelper.entity.Notice;

/** 공지 저장·조회와 고정 공지 우선 페이지 조회 기능을 제공합니다. */
public interface NoticeRepository extends JpaRepository<Notice, Long> {

	Page<Notice> findAllByOrderByPinnedDescCreatedAtDesc(Pageable pageable);
}
