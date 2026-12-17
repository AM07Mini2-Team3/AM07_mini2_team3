-- MariaDB 11.4 신규 DB용 V1. Flyway가 적용한다.
CREATE TABLE departments (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    UNIQUE KEY uk_departments_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE employees (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    password VARCHAR(255) NULL,
    token_version BIGINT NOT NULL DEFAULT 0,
    name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(30) NULL,
    position VARCHAR(100) NULL,
    roles VARCHAR(50) NOT NULL DEFAULT 'ROLE_EMPLOYEE',
    total_leave DECIMAL(4,1) NOT NULL DEFAULT 15.0,
    used_leave DECIMAL(4,1) NOT NULL DEFAULT 0.0,
    department_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    registered_at DATETIME(6) NULL,
    UNIQUE KEY uk_employees_email (email),
    CONSTRAINT fk_employees_department FOREIGN KEY (department_id) REFERENCES departments (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE signup_verifications (
    employee_id BIGINT NOT NULL PRIMARY KEY,
    code_hash VARCHAR(64) NOT NULL,
    attempt_count INT NOT NULL DEFAULT 0,
    sent_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    used_at DATETIME(6) NULL,
    CONSTRAINT fk_signup_verifications_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE refresh_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    token_version BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    UNIQUE KEY uk_refresh_token_hash (token_hash),
    KEY idx_refresh_employee (employee_id),
    CONSTRAINT fk_refresh_tokens_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE leave_request (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    type ENUM('ANNUAL','HALF','SICK') NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days DECIMAL(4,1) NOT NULL,
    reason VARCHAR(200) NULL,
    status ENUM('PENDING','APPROVED','REJECTED','CANCELED') NOT NULL DEFAULT 'PENDING',
    reject_reason VARCHAR(200) NULL,
    created_at DATETIME(6) NOT NULL,
    KEY idx_leave_request_employee_status (employee_id, status),
    CONSTRAINT fk_leave_request_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE supply_request (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    item_name VARCHAR(50) NOT NULL,
    quantity INT NOT NULL,
    reason VARCHAR(200) NULL,
    status ENUM('PENDING','APPROVED','REJECTED','CANCELED') NOT NULL DEFAULT 'PENDING',
    reject_reason VARCHAR(200) NULL,
    created_at DATETIME(6) NOT NULL,
    KEY idx_supply_request_employee_status (employee_id, status),
    CONSTRAINT ck_supply_request_quantity CHECK (quantity BETWEEN 1 AND 10),
    CONSTRAINT fk_supply_request_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE notice (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    title VARCHAR(100) NOT NULL,
    content TEXT NOT NULL,
    pinned BIT(1) NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    KEY idx_notice_pinned_created (pinned, created_at),
    CONSTRAINT fk_notice_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
