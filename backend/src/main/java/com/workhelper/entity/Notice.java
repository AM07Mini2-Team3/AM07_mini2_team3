package com.workhelper.entity;

import java.util.Objects;

import org.hibernate.annotations.ColumnDefault;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 작성자, 제목, 내용과 고정 여부를 포함한 공지를 저장합니다. */
@Entity
@Table(name = "notice", indexes = {
		@Index(name = "idx_notice_pinned_created", columnList = "pinned, created_at")
})
public class Notice extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id; // 공지 ID

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "employee_id", nullable = false)
	private Employee author; // 공지 작성 직원

	@NotBlank
	@Size(max = 100)
	@Column(nullable = false, length = 100)
	private String title; // 공지 제목

	@NotBlank
	@Column(nullable = false, columnDefinition = "TEXT")
	private String content; // 공지 내용

	@ColumnDefault("false")
	@Column(nullable = false)
	private boolean pinned; // 상단 고정 여부

	protected Notice() {
	}

	public Notice(Employee author, String title, String content, boolean pinned) {
		this.author = Objects.requireNonNull(author, "author must not be null");
		setTitle(title);
		setContent(content);
		this.pinned = pinned;
	}

	public Long getId() {
		return id;
	}

	public Employee getAuthor() {
		return author;
	}

	public String getTitle() {
		return title;
	}

	public String getContent() {
		return content;
	}

	public boolean isPinned() {
		return pinned;
	}

	public void update(String title, String content, boolean pinned) {
		setTitle(title);
		setContent(content);
		this.pinned = pinned;
	}

	private void setTitle(String title) {
		if (title == null || title.isBlank() || title.length() > 100) {
			throw new IllegalArgumentException("Title must contain 1 to 100 characters");
		}
		this.title = title;
	}

	private void setContent(String content) {
		if (content == null || content.isBlank()) {
			throw new IllegalArgumentException("Content must not be blank");
		}
		this.content = content;
	}
}
