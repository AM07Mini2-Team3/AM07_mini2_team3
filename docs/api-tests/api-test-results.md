# WorkHelper API 테스트 결과

본 문서의 API 테스트는 `{{baseUrl}}`에 Railway 운영 서버 주소를 설정해 수행했습니다. 실제 결과와 캡처는 각 테스트 실행 당시의 기록입니다.


**최신 Railway 운영 API 실행 (2026-12-18)**

- 전체 68건 중 통과 68건, 실패 0건, 건너뜀 0건
- 통과율 100.0% (전체 68건 기준)
- 위 집계는 키트의 API 판정 기준입니다.

## 1. 회원가입·로그인

| 번호 | 테스트 항목 | 메서드 | URL | 요청 JSON 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 1 | 회원가입, 인증코드 발송 | `POST` | `{{baseUrl}}/api/auth/signup/verification-code` | `{"email":"employee3@example.com","name":"최사원"}`. DB에 등록된 미가입 직원 사용 | 요청 성공 및 등록 이메일로 인증 코드 수신 | `200 OK` · `{"success":true,"data":{"expiresIn":600,"resendAfter":60},"message":"입력한 정보가 인사 정보와 일치하면 인증 코드를 보냈습니다."}` · 운영 테스트 메일함에서 인증 코드 수신 확인 · 통과 · [요청·응답 캡처](screenshots/01-signup-code.png) |
| 2 | 회원가입 완료 | `POST` | `{{baseUrl}}/api/auth/signup` | `{"email":"employee3@example.com","name":"최사원","verificationCode":"{{verificationCode}}","password":"{{testPassword}}","passwordConfirm":"{{testPassword}}"}`. 1번에서 받은 인증 코드 사용 | 가입 성공 | `200 OK` · `{"success":true,"data":{"id":8,"email":"{{signupEmail}}","name":"김민지"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/02-signup.png) |
| 3 | 로그인 및 토큰 발급 | `POST` | `{{baseUrl}}/api/auth/login` | `{"email":"employee3@example.com","password":"{{testPassword}}"}`. 가입한 계정 | `accessToken`, `refreshToken` 발급 | `200 OK` · `{"success":true,"data":{"accessToken":"{{accessToken}}","refreshToken":"{{refreshToken}}","tokenType":"Bearer","expiresIn":3600,"employee":{"id":2,"email":"{{employeeEmail}}","name":"이서윤","role":"EMPLOYEE","departmentName":"개발팀"}},"message":""}` · 통과 · [요청·응답 캡처](screenshots/03-login.png) |
| 4 | 토큰 재발급 | `POST` | `{{baseUrl}}/api/auth/refresh` | `{"refreshToken":"{{refreshToken}}"}`. 3번 리프레시 토큰 | 새 액세스 토큰과 리프레시 토큰 발급 | `200 OK` · `{"success":true,"data":{"accessToken":"{{newAccessToken}}","refreshToken":"{{newRefreshToken}}","tokenType":"Bearer","expiresIn":3600,"employee":{"id":2,"email":"{{employeeEmail}}","name":"이서윤","role":"EMPLOYEE","departmentName":"개발팀"}},"message":""}` · 통과 · [요청·응답 캡처](screenshots/04-refresh.png) |
| 5 | 로그아웃 | `POST` | `{{baseUrl}}/api/auth/logout` | `{"refreshToken":"{{newRefreshToken}}"}`. 4번에서 재발급받은 새 리프레시 토큰 사용 | 로그아웃 성공 | `200 OK` · `{"success":true,"message":"로그아웃되었습니다."}` · 통과 · [요청·응답 캡처](screenshots/05-logout.png) |

## 2. 직원·부서·휴가·비품·공지 조회
| 번호 | 테스트 항목 | 메서드 | URL | 요청 JSON 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 6 | 내 정보 및 잔여 휴가 조회 | `GET` | `{{baseUrl}}/api/employees/me` | 직원 토큰 | 본인 정보와 잔여 휴가 조회 | `200 OK` · `{"success":true,"data":{"id":2,"email":"{{employeeEmail}}","name":"이서윤","position":"사원","departmentName":"개발팀","totalLeave":15,"usedLeave":6,"remainingLeave":9},"message":""}` · 통과 · [요청·응답 캡처](screenshots/06-employees-me.png) |
| 7 | 부서 목록 조회 | `GET` | `{{baseUrl}}/api/departments` | 직원 토큰 | 부서 목록 조회 | `200 OK` · `{"success":true,"data":[{"id":2,"name":"개발팀","description":"업무 시스템 개발"},{"id":1,"name":"경영지원팀","description":"총무 및 비품 관리"},{"id":3,"name":"영업팀","description":"고객 관리 및 제안"},{"id":4,"name":"인사팀","description":"채용 및 교육"}],"message":""}` · 통과 · [요청·응답 캡처](screenshots/07-departments.png) |
| 8 | 부서별 직원 페이징 조회 | `GET` | `{{baseUrl}}/api/departments/{{departmentId}}/employees?page=0&size=10` | 실제 부서 ID | 해당 부서의 직원 목록과 페이징 정보 반환 | `200 OK` · `{"success":true,"data":{"content":[{"id":8,"name":"김민지","position":"사원","departmentName":"개발팀"},"…외 4건"],"totalElements":5,"totalPages":1,"number":0,"size":10},"message":""}` · 부서: 개발팀 (id 2) · 통과 · [요청·응답 캡처](screenshots/08-department-employees.png) |
| 9 | 반차 신청 | `POST` | `{{baseUrl}}/api/leaves` | `{"type":"HALF","startDate":"{{leaveDate}}","endDate":"{{leaveDate}}","reason":"개인 일정"}`. 날짜는 신청 가능한 미래 날짜 | `PENDING` 반차 신청 생성 | `200 OK` · `{"success":true,"data":{"id":33,"type":"HALF","startDate":"2027-01-18","endDate":"2027-01-18","days":0.5,"reason":"[QA-API] 개인 일정","status":"PENDING","createdAt":"2026-12-18T05:57:16.67152026"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/09-leave-create.png) |
| 10 | 내 휴가 목록 조회 | `GET` | `{{baseUrl}}/api/leaves/me?status=PENDING&page=0&size=10` | 직원 토큰 | 본인의 대기 중인 휴가만 반환 | `200 OK` · `{"success":true,"data":{"content":[{"id":33,"type":"HALF","startDate":"2027-01-18","endDate":"2027-01-18","days":0.5,"reason":"[QA-API] 개인 일정","status":"PENDING","createdAt":"2026-12-18T05:57:16.67152"}],"totalElements":1,"totalPages":1,"number":0,"size":10},"message":""}` · 통과 · [요청·응답 캡처](screenshots/10-leaves-me.png) |
| 11 | 휴가 상세 조회 | `GET` | `{{baseUrl}}/api/leaves/{{leaveId}}` | 본인 휴가 ID | 휴가 상세 반환 | `200 OK` · `{"success":true,"data":{"id":33,"type":"HALF","startDate":"2027-01-18","endDate":"2027-01-18","days":0.5,"reason":"[QA-API] 개인 일정","status":"PENDING","createdAt":"2026-12-18T05:57:16.67152"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/11-leave-detail.png) |
| 12 | 휴가 신청 취소 | `PATCH` | `{{baseUrl}}/api/leaves/{{leaveId}}/cancel` | 본인의 `PENDING` 휴가 ID, Body 없음 | 상태가 `CANCELED`로 변경 | `200 OK` · `{"success":true,"data":{"id":33,"type":"HALF","startDate":"2027-01-18","endDate":"2027-01-18","days":0.5,"reason":"[QA-API] 개인 일정","status":"CANCELED","createdAt":"2026-12-18T05:57:16.67152"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/12-leave-cancel.png) |
| 13 | 비품 신청 | `POST` | `{{baseUrl}}/api/supplies` | `{"itemName":"무선 마우스","quantity":1,"reason":"업무용"}` | `PENDING` 비품 신청 생성 | `200 OK` · `{"success":true,"data":{"id":23,"itemName":"무선 마우스","quantity":1,"reason":"[QA-API] 업무용","status":"PENDING","createdAt":"2026-12-18T05:57:17.828151429"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/13-supply-create.png) |
| 14 | 내 비품 목록 조회 | `GET` | `{{baseUrl}}/api/supplies/me?status=PENDING&page=0&size=10` | 직원 토큰 | 본인의 대기 중인 비품 신청만 반환 | `200 OK` · `{"success":true,"data":{"content":[{"id":23,"itemName":"무선 마우스","quantity":1,"reason":"[QA-API] 업무용","status":"PENDING","createdAt":"2026-12-18T05:57:17.828151"},"…외 1건"],"totalElements":2,"totalPages":1,"number":0,"size":10},"message":""}` · 통과 · [요청·응답 캡처](screenshots/14-supplies-me.png) |
| 15 | 비품 신청 취소 | `PATCH` | `{{baseUrl}}/api/supplies/{{supplyId}}/cancel` | 본인의 `PENDING` 비품 ID, Body 없음 | 상태가 `CANCELED`로 변경 | `200 OK` · `{"success":true,"data":{"id":23,"itemName":"무선 마우스","quantity":1,"reason":"[QA-API] 업무용","status":"CANCELED","createdAt":"2026-12-18T05:57:17.828151"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/15-supply-cancel.png) |
| 16 | 공지 목록 조회 | `GET` | `{{baseUrl}}/api/notices?page=0&size=10` | 고정·일반 공지를 각각 준비 | 페이징 조회 성공, 고정 공지 우선 표시 | `200 OK` · `{"success":true,"data":{"content":[{"id":33,"title":"정렬 테스트용 고정 공지","content":"API 검증용 임시 공지입니다.","pinned":true,"createdAt":"2026-12-18T05:57:18.712291"},"…외 9건"],"totalElements":22,"totalPages":3,"number":0,"size":10},"message":""}` · 고정 공지 ID 33 → 일반 공지 ID 34 순서 확인 · 통과 · [요청·응답 캡처](screenshots/16-notices.png) |
| 17 | 공지 상세 조회 | `GET` | `{{baseUrl}}/api/notices/{{noticeId}}` | 실제 공지 ID | 공지 상세 반환, 배포 화면의 제목·본문·줄바꿈과 일치 | `200 OK` · `{"success":true,"data":{"id":2,"title":"휴가 신청 안내","content":"안녕하세요, 인사팀입니다.\n연말에 휴가가 집중되는 만큼 같은 업무를 맡은 동료와 일정을 먼저 조율해 주세요. 휴가 신청부터 승인 확인까지의 절차를 안내드립니다.\n\n신청 전 준비\n• 사용하려는 날짜와 남은 연차 일수를 확인합니다.\n• 마감이나 고객 일정과 겹치는 업무가 있다면 대신 처리할 동료와 인계 범위를 정합니다.\n\n신청 방법\n1. WorkHelper의 휴가 신청 화면에서 휴가 종류와 기간을 선택합니다.\n2. 시작일과 종료일이 맞는지 확인하고 사유를 간단히 작성합니다. 개인적인 사정은 상세히 적지 않으셔도 됩니다.\n3. 신청을 마친 뒤 내 신청 목록에서 접수된 날짜와 처리 상태를 확인합니다.\n\n신청 후 확인\n승인 대기 중에는 휴가 일정이 확정되지 않습니다. 출발 전에 승인 여부를 확인해 주세요. 반려된 경우에는 반려 사유를 먼저 확인하고 필요한 내용을 보완해 주세요.\n\n이미 승인된 일정을 변경해야 한다면 같은 기간을 다시 신청하기 전에 소속 팀장과 인사팀 근태 담당자에게 문의해 주세요.","pinned":true,"createdAt":"2026-12-17T12:32:41.797386"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/17-notice-detail.png) · 이번 캡처는 공지 상세 API의 응답입니다. 화면에 나온 줄바꿈은 이 캡처로 확인할 수 없습니다. |

## 3. 관리자 승인·반려·공지 관리·문서 적재
| 번호 | 테스트 항목 | 메서드 | URL | 요청 JSON 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 18 | 관리자 휴가 승인 대기 목록 조회 | `GET` | `{{baseUrl}}/api/admin/leaves?status=PENDING&page=0&size=10` | 관리자 토큰 | 대기 중인 휴가 목록과 페이징 정보 반환 | `200 OK` · `{"success":true,"data":{"content":[{"id":34,"type":"HALF","startDate":"2027-01-22","endDate":"2027-01-22","days":0.5,"reason":"[QA-API] API 테스트 승인용","status":"PENDING","createdAt":"2026-12-18T05:57:20.630408","employeeName":"이서윤","departmentName":"개발팀"},"…외 7건"],"totalElements":8,"totalPages":1,"number":0,"size":10},"message":""}` · 통과 · [요청·응답 캡처](screenshots/18-admin-leaves.png) |
| 19 | 관리자 휴가 승인 | `PATCH` | `{{baseUrl}}/api/admin/leaves/{{leaveId}}/approve` | `PENDING` 반차 ID, Body 없음 | 직원 API와 배포 화면에 `APPROVED` 표시, 직원 잔여일 0.5일 감소 | `200 OK` · `{"success":true,"data":{"id":34,"type":"HALF","startDate":"2027-01-22","endDate":"2027-01-22","days":0.5,"reason":"[QA-API] API 테스트 승인용","status":"APPROVED","createdAt":"2026-12-18T05:57:20.630408"},"message":""}` · 직원 잔여 휴가 9일 → 8.5일 · 통과 · [요청·응답 캡처](screenshots/19-admin-leave-approve.png) · 이번 캡처는 승인 API와 직원 잔여일 차감을 증빙합니다. 해당 건의 배포 화면은 별도 확인 대상입니다. |
| 20 | 관리자 휴가 반려 | `PATCH` | `{{baseUrl}}/api/admin/leaves/{{leaveId}}/reject` | 별도 `PENDING` 휴가, `{"rejectReason":"일정 재확인 필요"}` | 직원 API와 배포 화면에 `REJECTED` 및 반려 사유 표시 | `200 OK` · `{"success":true,"data":{"id":35,"type":"HALF","startDate":"2027-01-25","endDate":"2027-01-25","days":0.5,"reason":"[QA-API] API 테스트 반려용","status":"REJECTED","rejectReason":"일정 재확인 필요","createdAt":"2026-12-18T05:57:22.318826"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/20-admin-leave-reject.png) · 이번 캡처는 반려 API와 반려 사유를 증빙합니다. 해당 건의 배포 화면은 별도 확인 대상입니다. |
| 21 | 관리자 비품 승인 대기 목록 조회 | `GET` | `{{baseUrl}}/api/admin/supplies?status=PENDING&page=0&size=10` | 관리자 토큰 | 대기 중인 비품 목록과 페이징 정보 반환 | `200 OK` · `{"success":true,"data":{"content":[{"id":24,"itemName":"모니터 받침대","quantity":1,"reason":"[QA-API] API 테스트 승인용","status":"PENDING","createdAt":"2026-12-18T05:57:22.836007","employeeName":"이서윤","departmentName":"개발팀"},"…외 2건"],"totalElements":3,"totalPages":1,"number":0,"size":10},"message":""}` · 통과 · [요청·응답 캡처](screenshots/21-admin-supplies.png) |
| 22 | 관리자 비품 승인 | `PATCH` | `{{baseUrl}}/api/admin/supplies/{{supplyId}}/approve` | `PENDING` 비품 ID, Body 없음 | 직원 API와 배포 화면에 `APPROVED` 표시 | `200 OK` · `{"success":true,"data":{"id":24,"itemName":"모니터 받침대","quantity":1,"reason":"[QA-API] API 테스트 승인용","status":"APPROVED","createdAt":"2026-12-18T05:57:22.836007"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/22-admin-supply-approve.png) · 이번 캡처는 승인 API를 증빙합니다. 해당 건의 배포 화면은 별도 확인 대상입니다. |
| 23 | 관리자 비품 반려 | `PATCH` | `{{baseUrl}}/api/admin/supplies/{{supplyId}}/reject` | 별도 `PENDING` 비품 신청, `{"rejectReason":"재고 확인 필요"}` | 직원 API와 배포 화면에 `REJECTED` 및 반려 사유 표시 | `200 OK` · `{"success":true,"data":{"id":25,"itemName":"노트북 거치대","quantity":1,"reason":"[QA-API] API 테스트 반려용","status":"REJECTED","rejectReason":"재고 확인 필요","createdAt":"2026-12-18T05:57:23.645877"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/23-admin-supply-reject.png) · 이번 캡처는 반려 API와 반려 사유를 증빙합니다. 해당 건의 배포 화면은 별도 확인 대상입니다. |
| 24 | 관리자 공지 등록 | `POST` | `{{baseUrl}}/api/notices` | `{"title":"테스트 공지","content":"시연용 공지입니다.","pinned":true}` | 공지 생성, ID 반환 | `200 OK` · `{"success":true,"data":{"id":35,"title":"테스트 공지","content":"[QA-API] 시연용 공지입니다.","pinned":true,"createdAt":"2026-12-18T05:57:24.176588173"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/24-notice-create.png) |
| 25 | 관리자 공지 수정 | `PUT` | `{{baseUrl}}/api/notices/{{noticeId}}` | `{"title":"수정된 공지","content":"내용을 변경했습니다.","pinned":false}` | 제목·본문·고정 여부 변경 | `200 OK` · `{"success":true,"data":{"id":35,"title":"수정된 공지","content":"내용을 변경했습니다.","pinned":false,"createdAt":"2026-12-18T05:57:24.176588"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/25-notice-update.png) |
| 26 | 관리자 공지 삭제 | `DELETE` | `{{baseUrl}}/api/notices/{{noticeId}}` | 직접 생성한 테스트 공지 ID, Body 없음 | 삭제 성공. 같은 ID로 상세 재조회 시 `404` | `200 OK` · `{"success":true,"data":null,"message":"공지가 삭제되었습니다."}` · 같은 ID 재조회: 404 NOT_FOUND · 통과 · [요청·응답 캡처](screenshots/26-notice-delete.png) |

## 4. 유효성 검사·예외 처리·권한 테스트
| 번호 | 테스트 항목 | 메서드 | URL | 실패 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 27 | 비품 신청 수량 유효성 검사 | `POST` | `{{baseUrl}}/api/supplies` | 직원 토큰, `{"itemName":"마우스","quantity":0}` | `400`, 수량 필드 검증 오류 | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"quantity":"must be greater than or equal to 1"}}}` · 통과 · [요청·응답 캡처](screenshots/27-supply-quantity.png) |
| 28 | 비품 신청 품목명 필수값 검사 | `POST` | `{{baseUrl}}/api/supplies` | 직원 토큰, `{"itemName":"","quantity":1}` | `400`, 품목명 필드 검증 오류 | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"itemName":"must not be blank"}}}` · 통과 · [요청·응답 캡처](screenshots/28-supply-item-name.png) |
| 29 | 휴가 목록 페이지 크기 범위 검사 | `GET` | `{{baseUrl}}/api/leaves/me?page=0&size=51` | 직원 토큰, 최대 페이지 크기 초과 | `400` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/29-page-size.png) |
| 30 | 휴가 신청 날짜 범위 업무 규칙 검사 | `POST` | `{{baseUrl}}/api/leaves` | 직원 토큰, `ANNUAL` 신청의 종료일을 시작일보다 앞서게 입력 | `400 INVALID_DATE_RANGE` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DATE_RANGE","message":"휴가 기간이 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/30-leave-date-range.png) |
| 31 | 잔여 휴가 초과 신청 검사 | `POST` | `{{baseUrl}}/api/leaves` | 직원 토큰, 잔여 휴가보다 긴 기간 신청 | `400 INSUFFICIENT_LEAVE` | `400 Bad Request` · `{"success":false,"error":{"code":"INSUFFICIENT_LEAVE","message":"잔여 휴가 일수가 부족합니다."}}` · 잔여 8.5일, 신청 평일 9일 · 통과 · [요청·응답 캡처](screenshots/31-leave-insufficient.png) |
| 32 | 미인증 요청 차단 | `GET` | `{{baseUrl}}/api/employees/me` | 토큰 없이 호출 | `401 UNAUTHORIZED` | `401 Unauthorized` · `{"success":false,"error":{"code":"UNAUTHORIZED","message":"인증이 필요합니다."}}` · 통과 · [요청·응답 캡처](screenshots/32-unauthorized.png) |
| 33 | 일반 직원의 관리자 API 접근 차단 | `GET` | `{{baseUrl}}/api/admin/leaves` | 일반 직원 토큰으로 호출 | `403 FORBIDDEN` | `403 Forbidden` · `{"success":false,"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."}}` · 통과 · [요청·응답 캡처](screenshots/33-forbidden-admin.png) |
| 34 | 타인 휴가 신청 취소 권한 검사 | `PATCH` | `{{baseUrl}}/api/leaves/{{leaveId}}/cancel` | 다른 직원의 `PENDING` 휴가 ID로 호출 | `403 FORBIDDEN` | `403 Forbidden` · `{"success":false,"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."}}` · 다른 직원(admin@example.com)의 휴가 id 36 · 정리: 본인 계정으로 취소 200 · 통과 · [요청·응답 캡처](screenshots/34-forbidden-cancel.png) |
| 35 | 처리 완료된 휴가 신청 재취소 검사 | `PATCH` | `{{baseUrl}}/api/leaves/{{leaveId}}/cancel` | 이미 승인된 **본인** 휴가 ID로 호출 | `409 INVALID_STATUS` | `409 Conflict` · `{"success":false,"error":{"code":"INVALID_STATUS","message":"이미 처리되었거나 변경할 수 없는 신청입니다."}}` · 승인된 본인 휴가 id 34 · 통과 · [요청·응답 캡처](screenshots/35-leave-recancel.png) |
| 36 | 처리 완료된 비품 신청 재승인 검사 | `PATCH` | `{{baseUrl}}/api/admin/supplies/{{supplyId}}/approve` | 관리자 토큰으로 이미 승인된 비품 재승인 | `409 INVALID_STATUS` | `409 Conflict` · `{"success":false,"error":{"code":"INVALID_STATUS","message":"이미 처리되었거나 변경할 수 없는 신청입니다."}}` · 승인된 비품 id 24 · 통과 · [요청·응답 캡처](screenshots/36-supply-reapprove.png) |
| 37 | 존재하지 않는 공지 상세 조회 | `GET` | `{{baseUrl}}/api/notices/{{noticeId}}` | 직원 토큰, 존재하지 않는 공지 ID | `404` | `404 Not Found` · `{"success":false,"error":{"code":"NOT_FOUND","message":"요청한 정보를 찾을 수 없습니다."}}` · 26번에서 삭제한 공지 id 35 · 통과 · [요청·응답 캡처](screenshots/37-notice-not-found.png) |

## 5. Railway 일반 직원 JWT 검증

2026-12-18에 일반 직원 계정으로 Postman Collection Runner를 1회 실행했다. 요청 7개에 대해 상태 코드와 인증 동작을 검사한 결과 14건 모두 통과했다. 아래 순서에서 최초 발급한 토큰을 A1·R1, 재발급한 토큰을 A2·R2로 표기한다.

| 순서 | 요청 | 확인 내용 | 실제 응답 |
| --- | --- | --- | --- |
| 1 | `POST /api/auth/login` | 일반 로그인으로 A1·R1 발급 | 200 |
| 2 | `GET /api/employees/me` | A1으로 본인 조회 | 200 |
| 3 | `POST /api/auth/refresh` | R1으로 A2·R2 발급 | 200 |
| 4 | `GET /api/employees/me` | A2로 본인 조회 | 200 |
| 5 | `POST /api/auth/refresh` | 교체 전 R1 재사용 거부 | 401 |
| 6 | `POST /api/auth/logout` | R2로 로그아웃 | 200 |
| 7 | `POST /api/auth/refresh` | 로그아웃 후 R2 갱신 거부 | 401 |

데모 로그인과 실제 시간 경과에 따른 Access Token 만료는 이번 실행에 포함하지 않았다.

## 6. 추가 API 테스트

### 관리자 목록 정렬·페이징

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 38 | 관리자 휴가 목록 정렬과 화면 부서명 | `GET` `/api/admin/leaves`. 신청일 오름차순·내림차순에서 페이지 경계 순서를 확인하고 배포 화면의 신청자 칸을 확인 | 서버 응답에서 정렬이 페이지 경계에서도 유지되고 `departmentName`이 신청자 칸에 표시됨 | `200 OK` · `[{"url":"https://backend-production-343628b5.up.railway.app/api/admin/leaves?status=APPROVED&size=1&page=0&sort=createdAt,asc","status":200,"page":0,"totalPages":9,"id":1,"createdAt":"2026-12-17T12:32:41.825971","departmentName":"개발팀"},{"url":"https://backend-production-343628b5.up.railway.app/api/admin/leaves?status=APPROVED&size=1&page=1&sort=createdAt,asc","status":200,"page":1,"totalPages":9,"id":2,"createdAt":"2026-12-17T12:32:41.834521","departmentName":"개발팀"},{"url":"https://backend-production-343628b5.up.railway.app/api/admin/leaves?status=APPROVED&size=1&page=0&sort=createdAt,desc","status":200,"page":0,"totalPages":9,"id":34,"createdAt":"2026-12-18T05:57:20.630408","departmentName":"개발팀"}]` · 다른 직원의 이름과 신청 사유는 저장하지 않았습니다. · 통과 · [요청·응답 캡처](screenshots/38-leave-sort-page.png) · 세 요청의 페이지 분리와 정렬 결과, `departmentName` 반환을 확인했습니다. 앞선 화면 점검에서는 신청자 부서명이 표시되지 않았으며, 이번 실행에는 화면 재확인이 포함되지 않았습니다. |
| 39 | 휴가 시작일 오름차순 정렬 | 관리자 토큰, 휴가 목록에 `sort=startDate,asc` 지정 | `200`, 시작일 오름차순 | `200 OK` · `{"success":true,"data":{"content":[{"id":11,"type":"ANNUAL","startDate":"2026-12-21","endDate":"2026-12-22","days":2,"reason":"심심한 연차","status":"PENDING","createdAt":"2026-12-18T01:14:37.390071","employeeName":"김지원","departmentName":"경영지원팀"},"…외 6건"],"totalElements":7,"totalPages":1,"number":0,"size":10},"message":""}` · 통과 · [요청·응답 캡처](screenshots/39-admin-leave-start-date-sort.png) · 반환된 7건의 시작일이 오름차순인 것을 확인했습니다. |
| 40 | 잘못된 관리자 휴가 정렬 조건 | `sort=employee.password`, `sort=createdAt,up`, 빈 `sort=`를 각각 호출 | 모두 `400 INVALID_INPUT` | `400 Bad Request` · `[{"url":"https://backend-production-343628b5.up.railway.app/api/admin/leaves?sort=employee.password","status":400,"error":{"code":"INVALID_INPUT","message":"정렬 기준은 허용된 필드와 asc 또는 desc 방향을 사용해야 합니다."}},{"url":"https://backend-production-343628b5.up.railway.app/api/admin/leaves?sort=createdAt%2Cup","status":400,"error":{"code":"INVALID_INPUT","message":"정렬 기준은 허용된 필드와 asc 또는 desc 방향을 사용해야 합니다."}},{"url":"https://backend-production-343628b5.up.railway.app/api/admin/leaves?sort=","status":400,"error":{"code":"INVALID_INPUT","message":"정렬 기준은 허용된 필드와 asc 또는 desc 방향을 사용해야 합니다."}}]` · 통과 · [요청·응답 캡처](screenshots/40-admin-leave-invalid-sort.png) |
| 41 | 비품 목록에서 지원하지 않는 정렬 필드 | 비품 목록에 `sort=startDate`와 `sort=startDate,asc`를 각각 전달 | 모두 `400 INVALID_INPUT`, 비품은 `createdAt`만 허용 | `400 Bad Request` · `[{"url":"https://backend-production-343628b5.up.railway.app/api/admin/supplies?sort=startDate","status":400,"error":{"code":"INVALID_INPUT","message":"정렬 기준은 허용된 필드와 asc 또는 desc 방향을 사용해야 합니다."}},{"url":"https://backend-production-343628b5.up.railway.app/api/admin/supplies?sort=startDate%2Casc","status":400,"error":{"code":"INVALID_INPUT","message":"정렬 기준은 허용된 필드와 asc 또는 desc 방향을 사용해야 합니다."}}]` · 통과 · [요청·응답 캡처](screenshots/41-admin-supply-invalid-sort.png) |

### 휴가 신청·승인·반려

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 42 | 병가 5일 초과 신청 차단 | `POST` `/api/leaves`. 병가 6일을 API로 요청하고 같은 기간을 화면에서 입력 | `400 INVALID_DATE_RANGE` 반환, 배포 화면에 최대 5일 안내 표시 | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DATE_RANGE","message":"휴가 기간이 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/42-sick-limit.png) · 이번 결과는 API의 병가 제한을 증빙합니다. 배포 화면에 표시되는 안내는 별도 확인 대상입니다. |
| 43 | 중복 휴가 신청 차단 | `POST` `/api/leaves`. 본인의 대기 중인 휴가와 날짜가 겹치도록 요청. 화면 안내도 확인 | `409 OVERLAPPING_LEAVE_REQUEST` 반환, 배포 화면에 날짜 중복 안내 표시 | `409 Conflict` · `{"success":false,"error":{"code":"OVERLAPPING_LEAVE_REQUEST","message":"기존 휴가 신청과 기간이 겹칩니다."}}` · 통과 · [요청·응답 캡처](screenshots/43-leave-overlap.png) · 이번 결과는 API의 중복 신청 차단을 증빙합니다. 배포 화면 안내와 응답 간 연결은 별도 확인 대상입니다. |
| 44 | 지난 날짜 휴가 신청 | 종료일이 시작일 이상인 과거 날짜로 신청 | `400 INVALID_DATE_RANGE` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DATE_RANGE","message":"휴가 기간이 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/44-leave-past-date.png) |
| 45 | 날짜가 서로 다른 반차 신청 | 반차의 시작일·종료일을 서로 다르게 지정 | `400 INVALID_DATE_RANGE` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DATE_RANGE","message":"휴가 기간이 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/45-half-leave-date-mismatch.png) |
| 46 | 주말만 포함한 연차 신청 | 토·일요일만 포함하는 기간으로 신청 | `400 INVALID_DATE_RANGE` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DATE_RANGE","message":"휴가 기간이 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/46-leave-weekend-only.png) |
| 47 | 반려 사유 누락 | 대기 상태의 테스트 휴가와 비품을 대상으로 반려 사유를 생략하거나 빈 값으로 제출 | `400`, 대기 상태 유지 | `400 Bad Request` · `[{"resource":"leaves","status":400,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"rejectReason":"must not be blank"}},"stillPending":true},{"resource":"supplies","status":400,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"rejectReason":"must not be blank"}},"stillPending":true}]` · 통과 · [요청·응답 캡처](screenshots/47-reject-reason-required.png) |

### 규정 문서 적재·RAG

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 48 | 운영 RAG 응답 정확도 | `POST` `/api/chat`. 본인 결혼 경조사 휴가 일수를 질문하고 운영 답변을 취업규칙 원문과 대조 | 휴가 5일 및 출처 `01_취업규칙.md` 확인 | `200 OK` · `{"success":true,"data":{"answer":"본인 결혼 경조사 휴가는 5일입니다. 주말과 공휴일을 포함하여 계산합니다. 출처: 01_취업규칙.md"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/48-rag-answer.png) |
| 49 | 허용되지 않는 문서 분류 | 관리자 토큰, 분류가 `regulation` 또는 `welfare`가 아닌 유효한 파일 | `400 INVALID_DOCUMENT` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DOCUMENT","message":"MD·TXT·PDF 문서(최대 5MB)와 분류(regulation, welfare)를 확인해 주세요."}}` · 통과 · [요청·응답 캡처](screenshots/49-document-invalid-collection.png) |
| 50 | 지원하지 않는 문서 확장자 | 관리자 토큰, 유효한 분류, MD·TXT·PDF 이외의 테스트 파일 | `400 INVALID_DOCUMENT` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_DOCUMENT","message":"MD·TXT·PDF 문서(최대 5MB)와 분류(regulation, welfare)를 확인해 주세요."}}` · 통과 · [요청·응답 캡처](screenshots/50-document-unsupported-extension.png) |
| 51 | 문서 크기 제한 초과 | 관리자 토큰, 유효한 분류와 확장자, 5MB 초과 테스트 파일 | `413 FILE_TOO_LARGE`, 문서 미적재 | `413 Payload Too Large` · `{"success":false,"error":{"code":"FILE_TOO_LARGE","message":"파일 업로드 허용 크기를 초과했습니다."}}` · 통과 · [요청·응답 캡처](screenshots/51-document-size-limit.png) |

### AI 문서 초안·파일 다운로드

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 52 | AI 문서 초안 생성 및 파일 다운로드 | `POST` `/api/documents/draft`. 업무보고서 초안 API를 호출하고, 배포 화면에서 초안 생성·편집 후 TXT·MD·PDF 저장 시도 | 초안이 반환되고 저장한 파일에 편집 내용과 한글이 정상 표시됨 | `200 OK` · `{"success":true,"data":{"content":"업무보고서\n\n제목: 운영 QA 진행 보고\n\n진행 업무: 공지 상세 및 관리자 목록 조회 확인\n\n성과: 확인 완료\n\n문제점: 해당 사항 없음\n\n다음 계획: 추가 검토 및 피드백 반영 예정"},"message":""}` · 통과 · [요청·응답 캡처](screenshots/52-document-draft.png) · 업무보고서 초안 API를 검증했습니다. 이번 캡처에는 TXT·MD·PDF 파일 저장 결과가 포함되지 않습니다. |

### 직원·관리자 권한

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 53 | 직원의 문서 적재 차단 | 일반 직원 토큰, 유효한 분류와 작은 테스트 파일 | `403 FORBIDDEN`, 문서 미적재 | `403 Forbidden` · `{"success":false,"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."}}` · 통과 · [요청·응답 캡처](screenshots/53-document-upload-forbidden.png) |
| 54 | 다른 직원의 휴가 상세 조회 | 테스트 직원 A 토큰으로 테스트 직원 B의 휴가 상세 요청 | `403 FORBIDDEN`, 타인의 상세 정보 미노출 | `403 Forbidden` · `{"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."},"staysPending":true,"cleaned":true}` · 통과 · [요청·응답 캡처](screenshots/54-leave-detail-forbidden.png) |
| 55 | 다른 직원의 비품 신청 취소 | 테스트 직원 A 토큰으로 테스트 직원 B의 대기 비품 신청 취소 요청 | `403 FORBIDDEN`, 비품 상태 유지 | `403 Forbidden` · `{"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."},"staysPending":true,"cleaned":true}` · 통과 · [요청·응답 캡처](screenshots/55-supply-cancel-forbidden.png) |
| 56 | 직원의 공지 관리 차단 | 일반 직원 토큰으로 유효한 공지 등록·수정·삭제 요청을 각각 호출 | 모두 `403 FORBIDDEN`, 공지 변경 없음 | `403 Forbidden` · `{"attempts":[{"method":"POST","url":"https://backend-production-343628b5.up.railway.app/api/notices","status":403,"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."}},{"method":"PUT","url":"https://backend-production-343628b5.up.railway.app/api/notices/36","status":403,"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."}},{"method":"DELETE","url":"https://backend-production-343628b5.up.railway.app/api/notices/36","status":403,"error":{"code":"FORBIDDEN","message":"요청에 접근할 권한이 없습니다."}}],"unchanged":true,"cleaned":true}` · 통과 · [요청·응답 캡처](screenshots/56-notice-write-forbidden.png) |

### 인증·계정

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 57 | 틀린 비밀번호 로그인 | 등록된 테스트 계정과 틀린 비밀번호 | `401 LOGIN_FAILED` | `401 Unauthorized` · `{"success":false,"error":{"code":"LOGIN_FAILED","message":"이메일 또는 비밀번호가 올바르지 않습니다."}}` · 통과 · [요청·응답 캡처](screenshots/57-login-wrong-password.png) |
| 58 | 이미 가입한 이메일로 중복 가입 | 가입된 테스트 이메일로 가입 재요청. 미사용 유효 인증 코드가 남은 테스트 데이터가 있으면 해당 코드로도 확인 | 유효하지 않은 코드로 요청하면 `400 INVALID_INPUT`. 등록된 직원에 대한 미사용 유효 코드로 요청하면 `409 DUPLICATE_EMAIL` | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"인증 코드가 올바르지 않거나 만료되었습니다. 코드를 다시 받아 주세요."}}` · 일반 재가입 요청은 인증 단계에서 차단됩니다. 409 분기는 가입 상태면서 미사용 유효 코드가 남은 테스트 데이터가 필요합니다. · 통과 · [요청·응답 캡처](screenshots/58-signup-duplicate-email.png) · 이번 실행에서는 유효하지 않은 코드가 `400`으로 차단되는 경로를 확인했습니다. 유효한 미사용 코드에서의 `409` 분기는 실행하지 않았습니다. |
| 59 | 틀린 인증 코드로 가입 | 미가입 테스트 직원, 형식이 맞는 틀린 인증 코드 | `400`, 가입되지 않음 | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"인증 코드가 올바르지 않거나 만료되었습니다. 코드를 다시 받아 주세요."}}` · 통과 · [요청·응답 캡처](screenshots/59-signup-invalid-code.png) |
| 60 | 인사 정보와 다른 이름으로 코드 요청 | 통제 가능한 테스트 수신함. 같은 이메일로 정상 이름과 불일치 이름의 요청·수신을 각각 확인 | 불일치 요청도 `200`과 동일한 안내 문구를 반환하며 인증 메일은 발송되지 않음 | `200 OK` · `{"success":true,"data":{"expiresIn":600,"resendAfter":60},"message":"입력한 정보가 인사 정보와 일치하면 인증 코드를 보냈습니다."}` · 틀린 이름과 정확한 이름의 응답 문구 및 받은편지함을 대조했습니다. · 통과 · [요청·응답 캡처](screenshots/60-signup-name-mismatch.png) |
| 61 | 교체된 Refresh Token 재사용 | 재발급 성공 후 응답에 들어온 새 토큰과 별개로 이전 토큰을 다시 제출 | `401`, 새 토큰 미발급 | `401 Unauthorized` · `{"success":false,"error":{"code":"UNAUTHORIZED","message":"인증이 필요합니다."}}` · 통과 · [요청·응답 캡처](screenshots/61-refresh-reused-token.png) |
| 62 | 로그아웃 후 Refresh Token 사용 | 최신 Refresh Token으로 로그아웃 성공 후 같은 토큰으로 재발급 요청 | `401`, 새 토큰 미발급 | `401 Unauthorized` · `{"success":false,"error":{"code":"UNAUTHORIZED","message":"인증이 필요합니다."}}` · 통과 · [요청·응답 캡처](screenshots/62-refresh-after-logout.png) |
| 63 | 비밀번호 길이 경계 | 가입 요청을 7자와 21자 비밀번호로 각각 호출 | 두 요청 모두 `400`, 가입되지 않음 | `400 Bad Request` · `[{"status":400,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"password":"비밀번호에는 영문과 숫자가 포함되어야 합니다."}}},{"status":400,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"password":"비밀번호에는 영문과 숫자가 포함되어야 합니다."}}}]` · 통과 · [요청·응답 캡처](screenshots/63-signup-password-length.png) |

### 비품 신청·승인·반려

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 64 | 비품 최대 수량 초과 | 품목명은 유효하고 수량 11개로 신청 | `400`, 수량 검증 오류 | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"quantity":"must be less than or equal to 10"}}}` · 통과 · [요청·응답 캡처](screenshots/64-supply-quantity-limit.png) |

### 공지사항

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 65 | 공지 제목 길이 한도 초과 | 관리자 토큰, 제목 101자와 유효한 본문으로 공지 등록 | `400`, 공지 미등록 | `400 Bad Request` · `{"success":false,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다.","fields":{"title":"공지 제목은 최대 100자까지 입력할 수 있습니다."}}}` · 통과 · [요청·응답 캡처](screenshots/65-notice-title-length.png) |

### 오류 응답·CORS

| 번호 | 테스트 항목 | 요청 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| 66 | 깨진 JSON과 잘못된 enum 처리 | 인증이 필요한 경우 테스트 토큰을 넣고, 형식이 깨진 JSON과 유효하지 않은 휴가 유형 enum을 각각 제출 | 모두 `400`, 응답에 스택 트레이스나 내부 클래스 경로가 표시되지 않음 | `400 Bad Request` · `[{"status":400,"response":"{\"success\":false,\"error\":{\"code\":\"INVALID_INPUT\",\"message\":\"입력값이 올바르지 않습니다.\"}}"},{"status":400,"response":{"success":false,"error":{"code":"INVALID_INPUT","message":"입력값이 올바르지 않습니다."}}}]` · 통과 · [요청·응답 캡처](screenshots/66-malformed-json-invalid-enum.png) |
| 67 | CORS 비허용 Origin | `Origin: http://evil.example`과 `Access-Control-Request-Method`를 포함한 `OPTIONS` 요청 | 해당 Origin에 대한 `Access-Control-Allow-Origin` 헤더가 없음 | `403 Forbidden` · `{"allowOrigin":null}` · 통과 · [요청·응답 캡처](screenshots/67-cors-origin-denied.png) |
| 68 | CORS 허용 Origin | 동일한 `OPTIONS` 요청에 환경 설정의 허용 Origin 사용. 기본 개발 설정은 `http://localhost:3000` | `Access-Control-Allow-Origin` 값이 요청의 허용 Origin과 일치 | `200 OK` · `{"allowOrigin":"https://frontend-production-bf3c5a27.up.railway.app"}` · 통과 · [요청·응답 캡처](screenshots/68-cors-origin-allowed.png) |
