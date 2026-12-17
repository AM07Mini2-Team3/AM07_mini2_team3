# WorkHelper Postman API 테스트 결과

## 1. 회원가입·로그인

| 번호 | 테스트 항목 | 메서드 | URL | 요청 JSON 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 1 | 회원가입, 인증코드 발송 | `POST` | `http://localhost:8080/api/auth/signup/verification-code` | `{"email":"employee2@example.com","name":"배사원"}`. DB에 등록된 미가입 직원 사용 | 요청 성공, Mailpit에서 인증 코드 수신 | `200 OK` · `{"success":true,"data":{"expiresIn":600,"resendAfter":60},"message":"입력한 정보가 인사 정보와 일치하면 인증 코드를 보냈습니다."}` · Mailpit 수신 확인 · 통과 |
| 2 | 회원가입 완료 | `POST` | `http://localhost:8080/api/auth/signup` | `{"email":"employee2@example.com","name":"배사원","verificationCode":"{{verificationCode}}","password":"{{testPassword}}","passwordConfirm":"{{testPassword}}"}` | 가입 성공 | `200 OK` · `{"success":true,"data":{"id":7,"email":"employee2@example.com","name":"배사원"},"message":""}` · 통과 |
| 3 | 로그인 및 토큰 발급 | `POST` | `http://localhost:8080/api/auth/login` | `{"email":"employee2@example.com","password":"{{testPassword}}"}` | `accessToken`, `refreshToken` 발급 | `200 OK` · `{"success":true,"data":{"accessToken":"{{accessToken}}","refreshToken":"{{refreshToken}}","tokenType":"Bearer","expiresIn":3600,"employee":{"id":7,"email":"employee2@example.com","name":"배사원","role":"EMPLOYEE","departmentName":"테스트팀"}},"message":""}` · 통과 |
| 4 | 토큰 재발급 | `POST` | `http://localhost:8080/api/auth/refresh` | `{"refreshToken":"{{refreshToken}}"}` | 새 액세스 토큰과 리프레시 토큰 발급 | `200 OK` · `{"success":true,"data":{"accessToken":"{{newAccessToken}}","refreshToken":"{{newRefreshToken}}","tokenType":"Bearer","expiresIn":3600,"employee":{"id":7,"email":"employee2@example.com","name":"배사원","role":"EMPLOYEE","departmentName":"테스트팀"}},"message":""}` · 통과 |
| 5 | 로그아웃 | `POST` | `http://localhost:8080/api/auth/logout` | `{"refreshToken":"{{refreshToken}}"}`. 4번에서 재발급받은 새 리프레시 토큰 사용 | 로그아웃 성공 | `200 OK` · `{"success":true,"message":"로그아웃되었습니다."}` · 통과 |

## 2. 직원·부서·휴가·비품·공지 조회
| 번호 | 테스트 항목 | 메서드 | URL | 요청 JSON 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 6 | 내 정보 및 잔여 휴가 조회 | `GET` | `http://localhost:8080/api/employees/me` | 직원 토큰 | 본인 정보와 잔여 휴가 조회 | — |
| 7 | 부서 목록 조회 | `GET` | `http://localhost:8080/api/departments` | 직원 토큰 | 부서 목록 조회 | — |
| 8 | 부서별 직원 페이징 조회 | `GET` | `http://localhost:8080/api/departments/{{departmentId}}/employees?page=0&size=10` | 실제 부서 ID | 해당 부서의 직원 목록과 페이징 정보 반환 | — |
| 9 | 반차 신청 | `POST` | `http://localhost:8080/api/leaves` | `{"type":"HALF","startDate":"{{leaveDate}}","endDate":"{{leaveDate}}","reason":"개인 일정"}`. 날짜는 신청 가능한 미래 날짜 | `PENDING` 반차 신청 생성 | — |
| 10 | 내 휴가 목록 조회 | `GET` | `http://localhost:8080/api/leaves/me?status=PENDING&page=0&size=10` | 직원 토큰 | 본인의 대기 중인 휴가만 반환 | — |
| 11 | 휴가 상세 조회 | `GET` | `http://localhost:8080/api/leaves/{{leaveId}}` | 본인 휴가 ID | 휴가 상세 반환 | — |
| 12 | 휴가 신청 취소 | `PATCH` | `http://localhost:8080/api/leaves/{{leaveId}}/cancel` | 본인의 `PENDING` 휴가 ID, Body 없음 | 상태가 `CANCELED`로 변경 | — |
| 13 | 비품 신청 | `POST` | `http://localhost:8080/api/supplies` | `{"itemName":"무선 마우스","quantity":1,"reason":"업무용"}` | `PENDING` 비품 신청 생성 | — |
| 14 | 내 비품 목록 조회 | `GET` | `http://localhost:8080/api/supplies/me?status=PENDING&page=0&size=10` | 직원 토큰 | 본인의 대기 중인 비품 신청만 반환 | — |
| 15 | 비품 신청 취소 | `PATCH` | `http://localhost:8080/api/supplies/{{supplyId}}/cancel` | 본인의 `PENDING` 비품 ID, Body 없음 | 상태가 `CANCELED`로 변경 | — |
| 16 | 공지 목록 조회 | `GET` | `http://localhost:8080/api/notices?page=0&size=10` | 고정·일반 공지를 각각 준비 | 페이징 조회 성공, 고정 공지 우선 표시 | — |
| 17 | 공지 상세 조회 | `GET` | `http://localhost:8080/api/notices/{{noticeId}}` | 실제 공지 ID | 공지 상세 반환 | — |

## 3. 관리자 승인·반려·공지 관리·문서 적재
| 번호 | 테스트 항목 | 메서드 | URL | 요청 JSON 또는 테스트 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 18 | 관리자 휴가 승인 대기 목록 조회 | `GET` | `http://localhost:8080/api/admin/leaves?status=PENDING&page=0&size=10` | 관리자 토큰 | 대기 중인 휴가 목록과 페이징 정보 반환 | — |
| 19 | 관리자 휴가 승인 | `PATCH` | `http://localhost:8080/api/admin/leaves/{{leaveId}}/approve` | `PENDING` 반차 ID, Body 없음 | `APPROVED`로 변경. 직원 토큰으로 `/api/employees/me` 재조회 시 잔여일 `0.5` 감소 | — |
| 20 | 관리자 휴가 반려 | `PATCH` | `http://localhost:8080/api/admin/leaves/{{leaveId}}/reject` | 별도 `PENDING` 휴가, `{"rejectReason":"일정 재확인 필요"}` | `REJECTED`로 변경, 반려 사유 저장 | — |
| 21 | 관리자 비품 승인 대기 목록 조회 | `GET` | `http://localhost:8080/api/admin/supplies?status=PENDING&page=0&size=10` | 관리자 토큰 | 대기 중인 비품 목록과 페이징 정보 반환 | — |
| 22 | 관리자 비품 승인 | `PATCH` | `http://localhost:8080/api/admin/supplies/{{supplyId}}/approve` | `PENDING` 비품 ID, Body 없음 | `APPROVED`로 변경 | — |
| 23 | 관리자 비품 반려 | `PATCH` | `http://localhost:8080/api/admin/supplies/{{supplyId}}/reject` | 별도 `PENDING` 비품 신청, `{"rejectReason":"재고 확인 필요"}` | `REJECTED`로 변경, 반려 사유 저장 | — |
| 24 | 관리자 공지 등록 | `POST` | `http://localhost:8080/api/notices` | `{"title":"테스트 공지","content":"시연용 공지입니다.","pinned":true}` | 공지 생성, ID 반환 | — |
| 25 | 관리자 공지 수정 | `PUT` | `http://localhost:8080/api/notices/{{noticeId}}` | `{"title":"수정된 공지","content":"내용을 변경했습니다.","pinned":false}` | 제목·본문·고정 여부 변경 | — |
| 26 | 관리자 공지 삭제 | `DELETE` | `http://localhost:8080/api/notices/{{noticeId}}` | 직접 생성한 테스트 공지 ID, Body 없음 | 삭제 성공. 같은 ID로 상세 재조회 시 `404` | — |
| 27 | 관리자 RAG 문서 적재 | `POST` | `http://localhost:8080/api/admin/documents` | **Body → form-data**에서 `file`은 File, `collection`은 Text로 설정. 예시 분류 `regulation` | 문서 적재 성공, pgvector 저장 결과 확인 | — |

## 4. 유효성 검사·예외 처리·권한 테스트
| 번호 | 테스트 항목 | 메서드 | URL | 실패 조건 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|---|---|
| 28 | 비품 신청 수량 유효성 검사 | `POST` | `http://localhost:8080/api/supplies` | 직원 토큰, `{"itemName":"마우스","quantity":0}` | `400`, 수량 필드 검증 오류 | — |
| 29 | 비품 신청 품목명 필수값 검사 | `POST` | `http://localhost:8080/api/supplies` | 직원 토큰, `{"itemName":"","quantity":1}` | `400`, 품목명 필드 검증 오류 | — |
| 30 | 휴가 목록 페이지 크기 범위 검사 | `GET` | `http://localhost:8080/api/leaves/me?page=0&size=51` | 직원 토큰, 최대 페이지 크기 초과 | `400` | — |
| 31 | 휴가 신청 날짜 범위 업무 규칙 검사 | `POST` | `http://localhost:8080/api/leaves` | 직원 토큰, `ANNUAL` 신청의 종료일을 시작일보다 앞서게 입력 | `400 INVALID_DATE_RANGE` | — |
| 32 | 잔여 휴가 초과 신청 검사 | `POST` | `http://localhost:8080/api/leaves` | 직원 토큰, 잔여 휴가보다 긴 기간 신청 | `400 INSUFFICIENT_LEAVE` | — |
| 33 | 미인증 요청 차단 | `GET` | `http://localhost:8080/api/employees/me` | 토큰 없이 호출 | `401 UNAUTHORIZED` | — |
| 34 | 일반 직원의 관리자 API 접근 차단 | `GET` | `http://localhost:8080/api/admin/leaves` | 일반 직원 토큰으로 호출 | `403 FORBIDDEN` | — |
| 35 | 타인 휴가 신청 취소 권한 검사 | `PATCH` | `http://localhost:8080/api/leaves/{{leaveId}}/cancel` | 다른 직원의 `PENDING` 휴가 ID로 호출 | `403 FORBIDDEN` | — |
| 36 | 처리 완료된 휴가 신청 재취소 검사 | `PATCH` | `http://localhost:8080/api/leaves/{{leaveId}}/cancel` | 이미 승인된 **본인** 휴가 ID로 호출 | `409 INVALID_STATUS` | — |
| 37 | 처리 완료된 비품 신청 재승인 검사 | `PATCH` | `http://localhost:8080/api/admin/supplies/{{supplyId}}/approve` | 관리자 토큰으로 이미 승인된 비품 재승인 | `409 INVALID_STATUS` | — |
| 38 | 존재하지 않는 공지 상세 조회 | `GET` | `http://localhost:8080/api/notices/{{noticeId}}` | 직원 토큰, 존재하지 않는 공지 ID | `404` | — |















