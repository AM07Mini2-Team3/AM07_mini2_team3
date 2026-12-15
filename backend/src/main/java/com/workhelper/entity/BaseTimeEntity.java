package com.workhelper.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

/** 상속받은 엔티티의 생성 시각과 수정 시각을 공통 관리합니다. */
@MappedSuperclass
public abstract class BaseTimeEntity {

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt; // 최초 생성 시각

	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt; // 마지막 수정 시각

	@PrePersist
	protected void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		createdAt = now;
		updatedAt = now;
	}

	@PreUpdate
	protected void onUpdate() {
		updatedAt = LocalDateTime.now();
	}

	public LocalDateTime getCreatedAt() {
		return createdAt;
	}

	public LocalDateTime getUpdatedAt() {
		return updatedAt;
	}
}
