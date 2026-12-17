-- MariaDB 읽기 전용. 최초 로그인 전에 실행해야 됩니다.
SELECT DATABASE(), VERSION();
SELECT table_name, column_name, column_type, is_nullable, column_default, extra
FROM information_schema.columns WHERE table_schema = DATABASE()
ORDER BY table_name, ordinal_position;
SELECT table_name, constraint_name, constraint_type
FROM information_schema.table_constraints WHERE table_schema = DATABASE()
ORDER BY table_name, constraint_name;
SELECT table_name, column_name, referenced_table_name, referenced_column_name
FROM information_schema.key_column_usage
WHERE table_schema = DATABASE() AND referenced_table_name IS NOT NULL;
SELECT table_name, index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS indexed_columns
FROM information_schema.statistics WHERE table_schema = DATABASE()
GROUP BY table_name, index_name;
SELECT (SELECT COUNT(*) FROM departments) AS departments,
       (SELECT COUNT(*) FROM employees) AS employees,
       (SELECT COUNT(*) FROM notice) AS notices,
       (SELECT COUNT(*) FROM notice WHERE pinned = 1) AS pinned,
       (SELECT COUNT(*) FROM leave_request) AS leaves_count,
       (SELECT COUNT(*) FROM supply_request) AS supplies_count,
       (SELECT COUNT(*) FROM signup_verifications) AS verifications,
       (SELECT COUNT(*) FROM refresh_tokens) AS sessions_count;
SELECT 'leave' AS kind, status, COUNT(*) AS qty FROM leave_request GROUP BY status
UNION ALL
SELECT 'supply', status, COUNT(*) FROM supply_request GROUP BY status;
SELECT e.email, e.name, d.name AS department, e.roles, e.password IS NOT NULL AS registered,
       e.total_leave, e.used_leave, e.total_leave - e.used_leave AS remaining,
       COALESCE(a.approved, 0) AS approved_days
FROM employees e JOIN departments d ON d.id = e.department_id
LEFT JOIN (SELECT employee_id, SUM(days) AS approved FROM leave_request
           WHERE status = 'APPROVED' GROUP BY employee_id) a ON a.employee_id = e.id
ORDER BY e.email;
-- 아래 결과는 각각 0행이어야 합니다.
SELECT id FROM leave_request WHERE end_date < start_date OR days < 0
 OR (type = 'HALF' AND (start_date <> end_date OR days <> 0.5))
 OR (type = 'SICK' AND days <> 0) OR (type = 'ANNUAL' AND days <= 0);
SELECT id FROM supply_request WHERE quantity NOT BETWEEN 1 AND 10;
SELECT kind, id FROM (
 SELECT 'leave' AS kind, id, status, reject_reason FROM leave_request
 UNION ALL SELECT 'supply', id, status, reject_reason FROM supply_request
) r WHERE (status = 'REJECTED' AND COALESCE(TRIM(reject_reason), '') = '')
 OR (status <> 'REJECTED' AND reject_reason IS NOT NULL);
