# WorkHelper (사내 업무 도우미)

LG CNS AM INSPIRE CAMP 7기 · Mini Project 2 · Team 3

## 1. 프로젝트 소개

Spring Boot와 Spring AI를 활용한 AI 기반 사내 업무 지원 서비스입니다.

직원의 휴가 및 비품 신청, 공지사항 확인, 사내 규정 검색과 개인 업무 정보 조회를 지원하는 것을 목표로 합니다.

[WorkHelper 로그인](https://frontend-production-bf3c5a27.up.railway.app/login) · [로컬 시연](docs/8.DB_스키마와_시연데이터.md) · [Railway 배포 가이드](docs/9.Railway_배포_가이드.md)

### 관리자 화면 시연

발표자는 발표용 계정으로 일반 로그인해 실제 관리자 화면에서 시연용 신청을 처리합니다.

포트폴리오용 관리자 체험은 별도로 공유한 링크에서 비밀번호 없이 시작합니다. 기존 홈과 관리자 메뉴를 그대로 사용합니다.

- 휴가·비품 승인과 반려, 공지 작성·수정·삭제 결과는 해당 체험에서만 보입니다. 직원 데모와 신청을 공유하지 않습니다.
- 체험은 로그인 후 15분 동안 유지됩니다. 새로고침해도 변경 사항이 남습니다. **체험 초기화**를 누르면 예시 데이터가 복구되며 만료 시각은 그대로입니다.
- 규정 문서는 예시 목록만 볼 수 있습니다. 체험용 AI는 운영 규정과 실제 직원 정보를 조회하지 않습니다. 질문과 초안 생성에는 외부 AI 모델을 사용하므로 개인정보나 기밀 정보를 입력하지 마세요.

### 처음 사용하는 직원

1. 담당자에게 이름과 수신 가능한 이메일이 직원 명단에 등록되어 있는지 확인합니다.
2. [회원가입](https://frontend-production-bf3c5a27.up.railway.app/signup)에서 같은 이름과 이메일로 인증 코드를 요청합니다. 메일로 받은 숫자 6자리를 10분 안에 입력하고 비밀번호를 설정합니다.
3. 이미 가입한 직원은 이메일과 비밀번호로 로그인합니다. 부서·직급·권한은 사전에 등록한 직원 정보를 따릅니다.

### 주요 기능

- 회원가입 및 로그인 (JWT)
- 시연용 직원 바로 로그인 API (`POST /api/auth/demo-login`, 기본 비활성화). 공유 계정의 신청 내역은 다른 방문자에게도 보입니다. [사용 조건과 종료 절차](docs/9.Railway_배포_가이드.md#10-데모-로그인-운영)를 확인하세요.
- 내 직원 정보·잔여 휴가 및 부서 목록 조회
- 휴가 신청 및 승인·반려
- 비품 신청 및 승인·반려
- 공지사항 목록·상세 조회 및 관리자 등록·수정·삭제
- AI 챗봇 (Chat, RAG, Tool Calling)
- [AI 문서 자동화](docs/DocumentAutomation.md) — 업무보고서·회의록·공지사항 초안 작성 및 편집, TXT·MD·PDF 저장

AI 도우미에서 문서 종류를 고르고 메모를 입력합니다. 메모는 OpenAI로 전송되므로 민감한 정보는 제외해 주세요. 초안은 화면을 떠나기 전에 저장하세요. 공지사항 초안은 자동으로 게시되지 않습니다.

## 2. 기술 스택

| 구분 | 기술 |
| --- | --- |
| Backend | Java 17, Spring Boot 4.0.10, Spring Data JPA |
| Security | Spring Security, JJWT 0.12.7 |
| AI | Spring AI 2.0.3, OpenAI, RAG, Tool Calling |
| Frontend | React, Vite, React Router, Zustand, Axios |
| Database | MariaDB 11, PostgreSQL 16 + pgvector |
| Build | Maven Wrapper, npm |
| 배포 | Railway, Docker, Nginx, Flyway |
| 가입 인증 메일 | 로컬 Mailpit, 운영 Brevo HTTPS API |
| Collaboration | GitHub, GitHub Projects, GitHub Actions, CodeRabbit |

## 3. 프로젝트 구조

```text
AM07_mini2_team3/
├── .github/                  # GitHub 협업 및 CI 설정
├── backend/
│   ├── .mvn/wrapper/
│   ├── src/main/
│   │   ├── java/com/workhelper/
│   │   │   ├── ai/           # controller, dto, runner, service, tool
│   │   │   ├── config/
│   │   │   ├── controller/
│   │   │   ├── dto/          # common, request, response
│   │   │   ├── entity/
│   │   │   ├── exception/
│   │   │   ├── repository/
│   │   │   ├── runner/
│   │   │   ├── security/
│   │   │   └── service/
│   │   └── resources/
│   │       ├── db/migration/
│   │       ├── docs/         # RAG용 사내 규정 문서
│   │       ├── prompts/
│   │       └── application*.properties
│   ├── src/test/java/com/workhelper/
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── mvnw
│   ├── mvnw.cmd
│   └── pom.xml
├── docs/                     # 설계·개발·배포 문서 및 API 테스트 결과
│   ├── api-tests/
│   │   ├── screenshots/
│   │   └── api-test-results.md
│   ├── db/
│   ├── DocumentAutomation.md
│   ├── git-workflow.md
│   └── *.md                  # numbered design, development, deployment guides
├── frontend/
│   ├── nginx/default.conf.template
│   ├── public/
│   ├── src/
│   │   ├── components/       # atoms, molecules, organisms, templates
│   │   ├── constants/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── store/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── types.js
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── scripts/railway-smoke.sh
├── .env.example              # 환경변수 템플릿
├── .gitignore
├── compose.smoke.yaml        # 배포 스모크 테스트용 Compose 설정
├── compose.yaml              # 로컬 데이터베이스 및 Mailpit 실행 설정
├── package-lock.json
└── README.md
```

## 4. 팀 구성

| 팀원 | 담당 영역 |
| --- | --- |
| 석준 | Backend / 공통 설정 |
| 상아 | Backend |
| 해을 | AI |
| 창현 | AI |
| 수아 | Frontend |
| 사빈 | Frontend |
| 정민 | 공지사항 CRUD API, AI 문서 초안 생성·편집 및 파일 저장, 관리자 규정 문서 교체 시 변경 여부 확인 |

## 5. 개발 환경

### 사전 설치

- JDK 17
- Git
- Docker Desktop (로컬 데이터베이스 실행)
- Node.js 및 npm (Frontend)

Maven Wrapper를 사용하므로 Maven을 별도로 설치할 필요는 없습니다.

### 저장소 Clone

```bash
git clone https://github.com/AM07Mini2-Team3/AM07_mini2_team3.git
cd AM07_mini2_team3
git switch develop
```

### 환경변수 파일 생성

프로젝트 루트에서 `.env.example`을 참고하여 `.env` 파일을 생성합니다.

이미 `.env` 파일이 있는 경우 기존 파일을 덮어쓰지 않습니다.

**Windows PowerShell**

```powershell
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
```

**Git Bash / macOS / Linux**

```bash
if [ ! -f .env ]; then
    cp .env.example .env
fi
```

### 환경변수 설정

최초 Docker Compose 실행 전에 프로젝트 루트의 `.env` 파일을 설정합니다.

| 환경변수 | 설명 |
| --- | --- |
| `DB_URL` | MariaDB JDBC 접속 주소 |
| `DB_NAME` | MariaDB 데이터베이스 이름 |
| `DB_PORT` | MariaDB 호스트 포트 |
| `DB_USERNAME` | MariaDB 사용자 계정 |
| `DB_PASSWORD` | MariaDB 사용자 비밀번호 |
| `DB_ROOT_PASSWORD` | MariaDB 관리자 비밀번호 |
| `VECTOR_DB_URL` | PostgreSQL JDBC 접속 주소 |
| `VECTOR_DB_NAME` | PostgreSQL 데이터베이스 이름 |
| `VECTOR_DB_PORT` | PostgreSQL 호스트 포트 |
| `VECTOR_DB_USERNAME` | PostgreSQL 사용자 계정 |
| `VECTOR_DB_PASSWORD` | PostgreSQL 사용자 비밀번호 |
| `OPENAI_API_KEY` | OpenAI API 인증 키 |
| `JWT_SECRET` | JWT 서명에 사용하는 비밀 키 |
| `SIGNUP_HMAC_SECRET` | 이메일 인증 코드 보호용 HMAC 비밀 키 |

`DB_NAME` 또는 `DB_PORT`를 변경하는 경우 `DB_URL`의 데이터베이스 이름과 포트도 함께 변경합니다.

`VECTOR_DB_NAME` 또는 `VECTOR_DB_PORT`를 변경하는 경우에도 `VECTOR_DB_URL`을 동일하게 수정합니다.

기존 DB 볼륨이 있는 경우 환경변수 변경만으로 기존 데이터베이스 이름이 변경되지는 않습니다.

DB 계정 및 비밀번호는 Docker Compose의 설정과 일치해야 합니다. 기존 DB 볼륨이 있다면 현재 DB에 등록된 계정 정보를 사용합니다.

Docker Compose와 Spring Boot의 properties 로더가 같은 `.env` 파일을 읽으므로 DB 비밀번호에는 충분히 긴 무작위 영문·숫자 또는 16진수 문자열을 사용합니다.

역슬래시(`\`), 달러 기호(`$`), 따옴표, 공백 등 파서마다 다르게 해석될 수 있는 문자는 피합니다.

새 DB 비밀번호는 다음 명령어로 생성할 수 있습니다.

```bash
openssl rand -hex 24
```

기존 DB의 비밀번호는 아래의 계정 변경 절차 없이 변경하지 않습니다.

`JWT_SECRET`은 UTF-8 기준 최소 32바이트 이상이어야 하며, 충분한 무작위성을 가진 값을 사용합니다.

Git Bash에서 다음 명령어로 생성할 수 있습니다.

```bash
openssl rand -hex 32
```

생성된 값을 `.env` 파일의 `JWT_SECRET`에 설정하고, `OPENAI_API_KEY`에는 사용 가능한 OpenAI API 인증 키를 설정합니다.

`SIGNUP_HMAC_SECRET`은 이메일 인증 코드의 HMAC-SHA256 생성에 사용합니다. 기존 JWT 비밀 키와는 별도의 32바이트 무작위 키를 사용합니다.

Git Bash에서 다음 명령어를 다시 실행합니다.

```bash
openssl rand -hex 32
```

생성된 64자리 16진수 문자열을 `.env`의 `SIGNUP_HMAC_SECRET`에 설정합니다. 값이 없거나 형식이 올바르지 않으면 백엔드가 시작되지 않습니다. 같은 DB에서 인증 코드를 발급하고 검증하는 서버들은 동일한 키를 사용해야 합니다. 키를 변경하거나 기존 SHA-256 저장 방식에서 전환한 경우 인증 코드를 다시 발급받아야 합니다.

실제 API Key, JWT Secret, Signup HMAC Secret, DB 비밀번호는 GitHub에 커밋하지 않습니다.

### 로컬 데이터베이스 실행

환경변수 설정을 완료한 후 Docker Desktop을 실행하고 프로젝트 루트에서 다음 명령어를 실행합니다.

```bash
docker compose up -d
docker compose ps
```

두 데이터베이스는 기본적으로 `localhost:3306` (MariaDB) 및 `localhost:5432` (PostgreSQL)에서 접근합니다.

포트가 충돌하면 개인 개발 환경의 `.env`에서 호스트 포트와 JDBC URL을 함께 변경합니다.

MariaDB 호스트 포트를 3307로 변경하는 예시:

```properties
DB_PORT=3307
DB_URL=jdbc:mariadb://localhost:3307/workhelper
```

PostgreSQL 호스트 포트를 5433으로 변경하는 예시:

```properties
VECTOR_DB_PORT=5433
VECTOR_DB_URL=jdbc:postgresql://localhost:5433/workhelper_vector
```

`.env.example`은 팀 공통 기본 포트인 3306, 5432를 유지합니다.

백엔드를 `backend/` 폴더에서 실행하면 루트 `.env`를 자동으로 읽습니다.

Compose의 로컬 개발용 기본 계정과 비밀번호는 운영 환경에서 재사용하지 않습니다.

### 회원가입 인증 메일 테스트

Mailpit은 로컬 개발 및 시연을 위한 테스트용 SMTP 서버입니다.

| 항목 | 설정 |
| --- | --- |
| SMTP 서버 | localhost:1025 |
| 웹 메일함 | http://localhost:8025 |

- 회원가입 인증 코드는 Mailpit 웹 메일함에서 확인합니다.
- 실제 직원 정보가 아닌 테스트용 직원 계정을 사용합니다.
- Railway의 `prod`에서는 백엔드가 Brevo로 발송합니다. 수신자 정보가 직원 명단과 일치하지 않아도 같은 응답이 돌아오므로 실제 수신 여부는 메일함에서 확인합니다.

### 기존 데이터베이스 볼륨 및 계정 변경 시 주의사항

DB의 초기 계정과 비밀번호는 새로운 데이터 볼륨이 초기화될 때 설정됩니다.

기존 볼륨이 있는 상태에서 `.env`만 수정해도 데이터베이스 내부의 계정 정보는 자동으로 변경되지 않습니다.

기존 DB 비밀번호를 변경해야 하는 경우 다음 순서로 진행합니다.

1. 기존 데이터베이스의 관리자 계정으로 접속합니다.
2. MariaDB는 `ALTER USER`, PostgreSQL은 `psql`의 `\password` 등을 이용해 대상 계정의 비밀번호를 변경합니다.
3. `.env`의 접속 정보를 실제 DB 계정 정보와 일치시킵니다.
4. `docker compose up -d`로 변경된 Compose 설정을 반영하고 백엔드를 재실행합니다.
5. DB 연결이 정상적으로 이루어지는지 확인합니다.

데이터를 유지해야 하는 경우 계정 변경을 위해 볼륨을 삭제하지 않습니다.

데이터는 Docker named volume에 보관됩니다.

`docker compose down`은 컨테이너와 네트워크를 제거하지만 named volume을 유지합니다.

`docker compose down -v`는 데이터 볼륨까지 삭제하므로 주의합니다.

이미지 다운로드 중 `context deadline exceeded`가 나오면 Docker Hub 연결이 시간 초과된 것입니다.

네트워크가 안정된 뒤 다음 명령어를 실행합니다.

```bash
docker compose pull mariadb
docker compose up -d
```

계속 실패하면 Docker Desktop을 재시작하고 VPN·프록시·방화벽의 Docker Hub 접근을 확인합니다. 데이터 볼륨을 삭제할 필요는 없습니다.

### Backend 컴파일

**Windows PowerShell**

```powershell
cd backend
.\mvnw.cmd clean compile
```

**Git Bash / macOS / Linux**

```bash
cd backend
./mvnw clean compile
```

`BUILD SUCCESS`가 출력되면 정상적으로 컴파일된 상태입니다.

실제 DB 연결 및 애플리케이션 기동은 별도로 검증합니다.

### 데이터베이스 및 도메인 구성

- 직원 및 부서 데이터는 MariaDB에 저장하고, AI 문서 벡터는 PostgreSQL(pgvector)에 저장합니다.
- `spring.datasource.*`는 MariaDB, `app.datasource.vector.*`는 pgvector 연결 설정입니다. 벡터 저장소에는 별도의 `JdbcTemplate`을 주입하여 JPA 기본 데이터소스와 혼용되지 않도록 구성했습니다.
- `Department`는 부서명과 설명을, `Employee`는 이름·이메일·전화번호·직책 및 소속 부서를 저장합니다. 이메일은 소문자로 정규화되며 이메일과 부서명은 중복될 수 없습니다.
- 기본 개발 환경은 Hibernate `update`를 사용합니다. `demo`와 `prod`는 Flyway가 MariaDB 스키마를 적용한 뒤 Hibernate가 `validate`로 확인합니다. PostgreSQL 벡터 저장소는 Spring AI가 별도로 초기화합니다.

### Backend 실행

Docker Compose 실행 상태 및 `.env` 설정을 확인한 후 `backend/` 디렉터리에서 실행합니다.

**Windows PowerShell**

```powershell
.\mvnw.cmd spring-boot:run
```

**Git Bash / macOS / Linux**

```bash
./mvnw spring-boot:run
```

백엔드의 기본 실행 주소는 `http://localhost:8080`입니다.

### Railway 배포와 확인

`develop`에서 검증한 변경을 `main`에 병합하면 Railway가 GitHub Actions 결과를 확인하고 두 서비스의 Dockerfile로 배포합니다. 환경변수만 변경할 때는 Railway에서 대기 중인 변경사항을 확인하고 Deploy를 실행합니다.

| 서비스 | 빌드 경로 | 정상 응답 |
| --- | --- | --- |
| React · Nginx | `/frontend` | [웹 상태 확인](https://frontend-production-bf3c5a27.up.railway.app/healthz) → `OK` |
| Spring Boot | `/backend` | [API 상태 확인](https://backend-production-343628b5.up.railway.app/actuator/health) → `{"status":"UP"}` |

헬스 체크 후에는 실제 로그인, 인증 메일 수신, 사내 규정 검색을 별도로 확인합니다. 운영 설정과 오류별 확인 방법은 [Railway 배포 가이드](docs/9.Railway_배포_가이드.md)에 정리했습니다.

2026-12-18 Railway 일반 직원 계정으로 토큰 재발급, 이전 토큰 재사용 차단, 로그아웃 후 갱신 거부를 확인했습니다. [Postman 검증 결과](docs/api-tests/api-test-results.md#5-railway-일반-직원-jwt-검증)

## 6. 브랜치 전략

| 브랜치 | 용도 |
| --- | --- |
| `main` | 최종 제출 및 Railway 배포 |
| `develop` | 기능 통합 및 검증 |
| `feature/*` | 기능 개발 |
| `fix/*` | 버그 수정 |
| `chore/*` | 환경 및 설정 관리 |
| `docs/*` | 문서 작성 및 수정 |

### 작업 및 병합 흐름

```text
feature/* → Pull Request → develop → Pull Request → main
```

### 작업 브랜치 생성

```bash
git switch develop
git pull origin develop
git switch -c feature/auth
```

### 작업 완료 후

```bash
git status
git add <수정한 파일>
git commit -m "feat: 로그인 API 구현"
git push -u origin feature/auth
```

GitHub에서 `develop`을 대상으로 Pull Request를 생성하고, 코드 리뷰 및 CI 검사 후 병합합니다.

## 7. 커밋 메시지 규칙

| Type | 설명 |
| --- | --- |
| `feat` | 기능 추가 |
| `fix` | 버그 수정 |
| `refactor` | 코드 리팩토링 |
| `docs` | 문서 수정 |
| `test` | 테스트 코드 |
| `style` | 코드 스타일 변경 |
| `chore` | 환경 및 기타 설정 |
| `build` | 빌드 및 의존성 변경 |
| `ci` | CI 설정 변경 |

### 작성 예시

```text
feat: 문서 업로드 API
feat(auth): JWT 로그인 구현
feat(ai): RAG 질의응답 추가
fix: 타 사용자 문서 조회 차단
docs: API 명세서 수정
chore: 공통 개발 환경 구성
```

## 8. 협업 규칙

- `main`, `develop` 브랜치에 직접 Push하지 않습니다.
- 작업 시작 전 `develop` 브랜치를 최신화합니다.
- 기능별 작업 브랜치를 생성하여 개발합니다.
- Pull Request 생성 후 코드 리뷰와 CI 결과를 확인합니다.
- GitHub Issues 및 Projects를 활용하여 작업을 관리합니다.
- 다른 팀원의 담당 코드를 수정하기 전 사전에 협의합니다.

### 코드 소유권

| 영역 | 담당자 |
| --- | --- |
| 업무별 Entity, Repository, Service, Controller | 해당 Backend 담당자 |
| `ai/` | AI 담당자 |
| `frontend/` | Frontend 담당자 |
| `security/`, `config/` | 공통 설정 담당자 |
| `pom.xml`, `application.properties` | 공통 설정 담당자 |

공통 설정 파일의 변경이 필요한 경우 담당자에게 요청하거나 사전에 협의합니다.

## 9. 보안 및 주의사항

다음 파일 및 정보는 커밋하지 않습니다.

- `.env` 및 실제 환경변수 파일
- API Key, JWT Secret, Signup HMAC Secret, DB 비밀번호
- 개인 키 파일 (`.pem`, `.key`)
- `node_modules/`, `target/`, `.next/`, `dist/`
- 기타 로컬 빌드 산출물

환경변수는 `.env.example`을 참고하며, 실제 값은 별도로 관리합니다.

현재 GitHub Actions는 백엔드 컴파일 검사를 수행합니다. DB 연결 및 애플리케이션 실행 테스트는 별도로 확인해야 합니다.
