# AM07\_mini2\_team3

Spring AI 기반 사내 업무 도우미 및 문서 자동화 서비스

# WorkHelper (사내 업무 도우미)



LG CNS AM INSPIRE CAMP 7기 Mini Project 2 - Team 3



\## 1. 프로젝트 소개



Spring Boot와 Spring AI를 활용한 AI 기반 사내 업무 지원 서비스입니다.



직원의 휴가 및 비품 신청, 공지사항 확인, 사내 규정 검색과 개인 업무 데이터 조회를 지원합니다.



\## 2. 주요 기능



\- 회원가입 및 로그인 (JWT)

\- 직원 및 부서 관리

\- 휴가 신청 및 승인

\- 비품 신청 및 승인

\- 공지사항 관리

\- AI 챗봇 (Chat, RAG, Tool)



\## 3. 기술 스택



\### Backend



\- Java 17

\- Spring Boot 4.0.10

\- Spring Data JPA

\- Spring Security

\- Spring AI 2.0.3

\- JJWT 0.12.7

\- Maven



\### Frontend



\- React

\- Vite

\- React Router

\- Zustand

\- Axios



\### Database



\- MariaDB 11

\- PostgreSQL 16 + pgvector



\### Collaboration



\- Git / GitHub

\- GitHub Projects

\- GitHub Actions

\- CodeRabbit



\## 4. 프로젝트 구조



```text

.

├── .github/       # GitHub 협업 및 자동화 설정

├── backend/      # Spring Boot + Spring AI

├── frontend/     # React

├── docs/         # 프로젝트 개발 산출물

├── .env.example  # 환경변수 템플릿

├── .gitignore

└── README.md

```



\## 5. 개발 환경



\- JDK 17

\- Git

\- Node.js 및 npm (Frontend)

\- Maven Wrapper (Backend)



\### 프로젝트 Clone



```bash

git clone https://github.com/AM07Mini2-Team3/AM07\_mini2\_team3.git

cd AM07\_mini2\_team3

git switch develop

```



\### Backend 컴파일



Windows:



```bash

cd backend

mvnw.cmd clean compile

```



Git Bash / macOS / Linux:



```bash

cd backend

./mvnw clean compile

```



DB 연결 및 애플리케이션 실행 방법은 팀 개발 환경 확정 후 추가합니다.



\## 6. 브랜치 전략



| Branch | Description |

|---|---|

| main | 안정적인 최종 버전 |

| develop | 개발 및 통합 브랜치 |

| feature/\* | 기능 개발 |

| fix/\* | 버그 수정 |

| chore/\* | 환경 설정 및 기타 작업 |

| docs/\* | 문서 작성 및 수정 |



\### 개발 절차



1\. GitHub Issue 생성

2\. develop 브랜치 최신화

3\. 작업 브랜치 생성

4\. 기능 개발 및 Commit

5\. Push 및 Pull Request 생성

6\. 코드 리뷰

7\. develop 브랜치 병합



\### 작업 브랜치 생성 예시



```bash

git switch develop

git pull origin develop

git switch -c feature/auth

```



\## 7. Commit Convention



| Type | Description |

|---|---|

| feat | 새로운 기능 |

| fix | 버그 수정 |

| docs | 문서 수정 |

| refactor | 코드 리팩토링 |

| style | 코드 스타일 변경 |

| test | 테스트 코드 |

| chore | 개발 환경 및 설정 |

| build | 빌드 및 의존성 변경 |

| ci | CI 설정 변경 |



\## 8. 팀 구성



| Name | Role |

|---|---|

| 석준 | Backend |

| 상아 | Backend |

| 해을 | AI |

| 창현 | AI |

| 수아 | Frontend |

| 사빈 | Frontend |



\## 9. 협업 및 보안 규칙



\- main 및 develop 브랜치에 직접 Push하지 않습니다.

\- 기능 개발은 개별 작업 브랜치에서 진행합니다.

\- Pull Request를 통해 코드를 병합합니다.

\- 공통 설정 파일은 담당자와 협의 후 수정합니다.

\- API Key, DB 비밀번호, JWT Secret은 GitHub에 업로드하지 않습니다.

\- 환경변수는 .env.example을 참고하여 각자 설정합니다.
