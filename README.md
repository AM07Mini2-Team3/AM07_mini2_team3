# WorkHelper (사내 업무 도우미)

LG CNS AM INSPIRE CAMP 7기 · Mini Project 2 · Team 3

## 1. 프로젝트 소개

Spring Boot와 Spring AI를 활용한 AI 기반 사내 업무 지원 서비스입니다.

직원의 휴가 및 비품 신청, 공지사항 확인, 사내 규정 검색과 개인 업무 정보 조회를 지원하는 것을 목표로 합니다.

### 주요 기능

- 회원가입 및 로그인 (JWT)
- 직원 및 부서 관리
- 휴가 신청 및 승인·반려
- 비품 신청 및 승인·반려
- 공지사항 관리
- AI 챗봇 (Chat, RAG, Tool Calling)

## 2. 기술 스택

| 구분            | 기술                                                  |
| ------------- | --------------------------------------------------- |
| Backend       | Java 17, Spring Boot 4.0.10, Spring Data JPA        |
| Security      | Spring Security, JJWT 0.12.7                        |
| AI            | Spring AI 2.0.3, OpenAI, RAG, Tool Calling          |
| Frontend      | React, Vite, React Router, Zustand, Axios           |
| Database      | MariaDB 11, PostgreSQL 16 + pgvector                |
| Build         | Maven Wrapper, npm                                  |
| Collaboration | GitHub, GitHub Projects, GitHub Actions, CodeRabbit |

## 3. 프로젝트 구조

```text
AM07_mini2_team3/
├── .github/                  # GitHub 협업 및 CI 설정
├── backend/
│   ├── src/main/
│   │   ├── java/com/workhelper/
│   │   │   ├── ai/
│   │   │   ├── config/
│   │   │   ├── controller/
│   │   │   ├── dto/
│   │   │   ├── entity/
│   │   │   ├── exception/
│   │   │   ├── repository/
│   │   │   └── security/
│   │   │   └── service/
│   │   └── resources/
│   │       ├── docs/
│   │       ├── prompts/
│   │       └── application.properties
│   ├── src/test/
│   └── pom.xml
├── frontend/                 # React 프론트엔드
├── docs/                     # 프로젝트 설계 및 개발 문서
├── .env.example              # 환경변수 템플릿
├── .gitignore
└── README.md
```

## 4. 팀 구성

| 팀원 | 담당 영역           |
| -- | --------------- |
| 석준 | Backend / 공통 설정 |
| 상아 | Backend         |
| 해을 | AI              |
| 창현 | AI              |
| 수아 | Frontend        |
| 사빈 | Frontend        |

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

### 로컬 데이터베이스 실행

Docker Desktop을 실행한 뒤 환경변수 파일을 만들고 MariaDB와 PostgreSQL(pgvector)을 시작합니다.

**Windows PowerShell**

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d
docker compose ps
```

**Git Bash / macOS / Linux**

```bash
if [ ! -f .env ]; then cp .env.example .env; fi
docker compose up -d
docker compose ps
```

`.env`가 이미 있으면 위 명령은 덮어쓰지 않습니다. 데이터베이스 호스트 포트는 기본적으로 MariaDB `3306`, PostgreSQL `5432`이며, `.env`의 `DB_PORT`와 `VECTOR_DB_PORT`로 변경할 수 있습니다. 포트를 변경한 경우 애플리케이션의 연결 URL도 같은 호스트 포트를 사용하도록 맞추세요. Compose는 로컬 개발용 기본 계정과 비밀번호를 사용하므로 운영 환경에서 재사용하지 마세요. 데이터는 Docker named volume에 보관되며, 컨테이너를 중지할 때는 `docker compose down`을 사용합니다. 데이터까지 삭제하는 `docker compose down -v`는 주의해서 실행하세요.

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

> 현재 공통 프로젝트 구조 및 컴파일 환경이 구성되어 있습니다.
> Compose는 로컬 데이터베이스만 제공하며, 애플리케이션의 DB 연결 설정과 서버 실행 및 통합 테스트 방법은 아직 구성되지 않았습니다.

## 6. 브랜치 전략

| 브랜치         | 용도         |
| ----------- | ---------- |
| `main`      | 최종 제출용     |
| `develop`   | 기능 통합 및 검증 |
| `feature/*` | 기능 개발      |
| `fix/*`     | 버그 수정      |
| `chore/*`   | 환경 및 설정 관리 |
| `docs/*`    | 문서 작성 및 수정 |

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

| Type       | 설명          |
| ---------- | ----------- |
| `feat`     | 기능 추가       |
| `fix`      | 버그 수정       |
| `refactor` | 코드 리팩토링     |
| `docs`     | 문서 수정       |
| `test`     | 테스트 코드      |
| `style`    | 코드 스타일 변경   |
| `chore`    | 환경 및 기타 설정  |
| `build`    | 빌드 및 의존성 변경 |
| `ci`       | CI 설정 변경    |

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

| 영역                                          | 담당자            |
| ------------------------------------------- | -------------- |
| 업무별 Entity, Repository, Service, Controller | 해당 Backend 담당자 |
| `ai/`                                       | AI 담당자         |
| `frontend/`                                 | Frontend 담당자   |
| `security/`, `config/`                      | 공통 설정 담당자      |
| `pom.xml`, `application.properties`         | 공통 설정 담당자      |

공통 설정 파일의 변경이 필요한 경우 담당자에게 요청하거나 사전에 협의합니다.

## 9. 보안 및 주의사항

다음 파일 및 정보는 커밋하지 않습니다.

- `.env` 및 실제 환경변수 파일
- API Key, JWT Secret, DB 비밀번호
- 개인 키 파일 (`.pem`, `.key`)
- `node_modules/`, `target/`, `.next/`, `dist/`
- 기타 로컬 빌드 산출물

환경변수는 `.env.example`을 참고하며, 실제 값은 별도로 관리합니다.

현재 GitHub Actions는 백엔드 컴파일 검사를 수행합니다. DB 연결 및 애플리케이션 실행 테스트는 별도로 확인해야 합니다.
