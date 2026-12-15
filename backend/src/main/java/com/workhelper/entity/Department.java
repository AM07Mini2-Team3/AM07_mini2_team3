package com.workhelper.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 사내 부서의 이름과 설명을 저장합니다. */
@Entity
@Table(
		name = "departments",
		uniqueConstraints = @UniqueConstraint(name = "uk_departments_name", columnNames = "name"))
public class Department extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id; // 부서 ID

	@NotBlank
	@Size(max = 100)
	@Column(nullable = false, length = 100)
	private String name; // 부서명

	@Size(max = 500)
	@Column(length = 500)
	private String description; // 부서 소개

	protected Department() {
	}

	public Department(String name, String description) {
		this.name = name;
		this.description = description;
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String description) {
		this.description = description;
	}
}
