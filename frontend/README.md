# WorkHelper Frontend

사내 업무 도우미 WorkHelper의 Frontend입니다. (React 19 + Vite + Tailwind CSS)

## 1. 실행 방법

```bash
cd frontend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev               # http://localhost:3000
```

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 (포트 3000 고정) |
| `npm run build` | 배포용 빌드 (`dist/`) |
| `npm run lint` | ESLint 코드 검사 (커밋 전 실행) |
| `npm run preview` | 빌드 결과 미리보기 |

### 환경변수

| 이름 | 예시 | 설명 |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080/api` | Backend API 주소 |

> `VITE_` 변수는 브라우저에 그대로 노출됩니다. API Key, 비밀번호 등 비밀값은 절대 넣지 않습니다.
> `.env`는 커밋하지 않고 `.env.example`만 커밋합니다.

### 추천 VS Code 확장

| 확장 | 이유 |
| --- | --- |
| **Tailwind CSS IntelliSense** | 우리 `@theme` 클래스(`bg-primary`, `text-caption` …) 자동완성, 마우스를 올리면 실제 CSS 값 표시 |
| **ESLint** | 저장할 때 문제 표시 |

## 2. 기술 스택

| 구분 | 기술 |
| --- | --- |
| UI | React 19 |
| 빌드 | Vite 7 |
| 스타일 | **Tailwind CSS v4** + `class-variance-authority`(cva) + `tailwind-merge` + `clsx` |
| 라우팅 | react-router-dom 7 |
| 상태 관리 | zustand 5 |
| HTTP | axios |
| 아이콘 | lucide-react |
| 코드 검사 | ESLint 9 |

### 왜 Tailwind + 직접 만든 컴포넌트인가

- **디자인 값을 코드로 강제합니다.** Tailwind 기본 색·글자 크기·모서리를 끄고 시안 값만 등록했습니다. `bg-blue-500`, `text-sm`처럼 디자인 밖의 값은 클래스 자체가 만들어지지 않습니다.
- **실행 비용이 없습니다.** 빌드할 때 쓰인 클래스만 CSS로 뽑습니다. (CSS-in-JS처럼 실행 중 스타일을 계산하지 않음)
- **UI 라이브러리(shadcn/ui 등)는 쓰지 않습니다.** 시안이 이미 정해져 있어 라이브러리 모양을 다시 덮는 비용이 더 크고, 핵심 이점인 Combobox·DatePicker 같은 복잡한 부품이 이 프로젝트엔 필요 없습니다. 선택은 `<select>`, 날짜는 `<input type="date">`, 확인 창은 `<dialog>`를 씁니다.
  > 복잡한 위젯이 꼭 필요해지면 shadcn/ui 부품을 하나씩 가져올 수 있습니다. (Tailwind 기반이라 그대로 호환)
- **아이콘은 lucide-react를 씁니다.** SVG 경로를 직접 붙여 넣지 않습니다. 쓴 아이콘만 빌드에 들어가고, 선 두께·크기가 통일됩니다.
  - 사용 예: `import { Eye } from 'lucide-react';` → `<Eye size={18} />` (색은 글자색 `text-*`를 따라감)
  - 장식용 아이콘은 기본으로 스크린 리더에서 숨겨집니다(`aria-hidden`). 아이콘만 있는 버튼은 버튼에 `aria-label`을 붙입니다.
  - 아이콘 목록: https://lucide.dev/icons · 로고처럼 브랜드 그림만 직접 SVG로 둡니다.

### 디자인 시안

- 화면·공통 컴포넌트 시안: https://claude.ai/artifact/Kp6jN8dn9Yy2r11xCJAP28
  - 홈, AI 도우미, 휴가, 비품, 로그인, 계정 등록, **공통 컴포넌트** 보드
- `src/styles/global.css`의 `@theme` 값은 시안의 "공통 컴포넌트" 보드와 1:1입니다. 색을 바꿀 땐 두 곳을 함께 바꿉니다.

## 3. 컴포넌트 설계 (Atomic Design)

화면을 작은 단위부터 조립하는 **아토믹 디자인**으로 컴포넌트를 나눕니다.

```text
atoms → molecules → organisms → templates → pages
(원자)    (분자)       (유기체)     (템플릿)     (페이지)
```

### 3.1 단계별 기준

| 단계 | 기준 | 예시 |
| --- | --- | --- |
| **atoms** | 더 이상 쪼갤 수 없는 가장 작은 UI. 업무 의미 없음 | 버튼, 입력창, 배지, 스피너 |
| **molecules** | atoms 몇 개를 묶은 작은 단위. 한 가지 역할만 함 | 라벨+입력창+오류문구, 페이지 번호 |
| **organisms** | 화면의 한 구역. 업무 의미가 생김 | 로그인 폼, 휴가 신청 목록, 사이드바 |
| **templates** | 화면의 뼈대(배치)만 정함. 실제 데이터 없음 | 사이드바+본문 레이아웃 |
| **pages** | 라우트 1개 = 페이지 1개. 데이터를 불러와 organisms에 전달 | 로그인 페이지, 휴가 신청 페이지 |

### 3.2 폴더 구조

```text
src/
├── components/
│   ├── atoms/                     # ✅ = 구현 완료
│   │   ├── Button.jsx             # ✅ variant · size · block · loading
│   │   ├── Input.jsx              # ✅
│   │   ├── Select.jsx             # ✅
│   │   ├── Textarea.jsx           # ✅
│   │   ├── fieldClasses.js        # ✅ Input·Select·Textarea 공통 클래스
│   │   ├── Badge.jsx              # ✅ 종류 라벨 (연차, 비품 ...)
│   │   ├── Card.jsx               # ✅
│   │   ├── Spinner.jsx            # ✅
│   │   └── Skeleton.jsx           # ✅ 목록·카드 로딩 자리
│   ├── molecules/
│   │   ├── FormField.jsx          # ✅ 라벨 + 입력 + 도움말/오류/확인 문구 (id·aria 자동 연결)
│   │   ├── PasswordInput.jsx      # ✅ 비밀번호 입력 + 보기/숨기기 버튼
│   │   ├── StatusBadge.jsx        # ✅ 신청 상태(대기/승인/반려/취소) 배지 + 반려 사유
│   │   ├── ErrorMessage.jsx       # ✅ API 오류(error.message) 안내
│   │   ├── EmptyState.jsx         # ✅ 빈 목록 안내 + 다음 행동
│   │   ├── Stepper.jsx            # ✅ 단계 진행 표시 ①②③ (계정 등록, 현재 단계 aria-current)
│   │   ├── SegmentedControl.jsx   # 휴가 유형처럼 2~4개 중 하나 선택 (hideLabel: 탭처럼 쓸 때 라벨 숨김)
│   │   ├── FilterChips.jsx        # 목록 상태 필터 (개수 표시)
│   │   ├── Pagination.jsx
│   │   ├── QuantityInput.jsx      # ✅ 수량 입력 (− 숫자 + , 최소·최대 안에서만)
│   │   ├── NavItem.jsx            # ✅ 메뉴 1개, 동그란 아이콘 (icon: 이름 말풍선 · float: 떠 있는 흰 버튼)
│   │   ├── UserMenu.jsx           # ✅ 내 계정 버튼 + 로그아웃 메뉴
│   │   ├── NewRequestMenu.jsx     # ✅ 헤더 '새 신청 ▾' (휴가·비품 신청으로 이동)
│   │   ├── ConfirmDialog.jsx      # ✅ 확인 창 (<dialog> 모달, Esc로 닫기, 처리 중 닫기 막음)
│   │   ├── ExpandableText.jsx     # ✅ 긴 글 2줄로 자르고 넘칠 때만 펼치기·접기
│   │   ├── SplashScreen.jsx       # ✅ 첫 로딩 화면 (로고 + 진행 막대, index.html 로딩 화면과 같은 모양)
│   │   ├── ChatBubble.jsx         # 챗봇 말풍선 1개
│   │   └── ChatInput.jsx          # 질문 입력창 + 전송 버튼
│   ├── organisms/
│   │   ├── common/PillNav.jsx     # ✅ 768px 이상: 왼쪽 가운데 떠 있는 알약 메뉴
│   │   ├── common/FabNav.jsx      # ✅ 768px 미만: 오른쪽 아래 버튼을 누르면 메뉴 아이콘이 위로 펼쳐짐
│   │   ├── common/AppHeader.jsx   # ✅ 공통 헤더 (현재 위치 · AI에게 묻기 · 새 신청, 모바일 계정 메뉴)
│   │   ├── LoginForm.jsx          # ✅ 이메일 + 비밀번호, 요청 중 표시 · 서버 오류 표시
│   │   ├── SignupInfoForm.jsx     # ✅ 계정 등록 1단계: 이메일·이름·비밀번호 → 인증 코드 요청
│   │   ├── SignupCodeForm.jsx     # ✅ 계정 등록 2단계: 6자리 코드, 다시 받기 카운트다운, 정보 수정
│   │   ├── SignupComplete.jsx     # ✅ 계정 등록 3단계: 완료 안내
│   │   ├── common/DataTable.jsx   # ✅ 공통 표 (열 정보를 props로 받음, getRowProps로 행 강조, hideBelow로 표 자리가 좁으면 사유·신청일 열 숨김) - 휴가·비품·승인 목록 공용
│   │   ├── common/RequestList.jsx # ✅ 신청 목록 틀 (상태 필터 + 정렬 + 표 + 페이지 이동) - 휴가·비품·승인 공용
│   │   ├── leave/LeaveForm.jsx    # ✅ 휴가 신청 폼 (병가 일수·기간 겹침 즉시 안내) / leave/LeaveList.jsx: 휴가 목록 열
│   │   ├── supply/SupplyForm.jsx  # ✅ 비품 신청 폼 / supply/SupplyList.jsx: 비품 목록 열
│   │   ├── notice/NoticeList.jsx  # ✅ 공지 목록 (고정 공지 회색 묶음·핀 / 최근 공지 구분선, 고른 공지 강조, '1 / 2 페이지') / notice/NoticeDetail.jsx: 공지 상세(관리자 수정·삭제) / notice/NoticeForm.jsx: 작성·수정 폼(관리자)
│   │   ├── common/LeaveCalendar.jsx   # ✅ 월간 휴가 캘린더 (승인·대기 막대, 최소 폭 없이 자리에 맞춤, 한 주 막대 2줄까지 · 넘친 사람은 날짜 칸에 이니셜 동그라미(좁으면 2개, 넓으면 3개 자리, 넘치면 +N) → 누르면 그날 목록 popover(긴 이름·기간은 줄바꿈), 마우스를 올리면 같은 휴가의 다른 날 동그라미도 강조). 승인 관리: 이름 + 3명 이상 쉬는 날 강조(아주 좁으면 인원 글자 없이 칸 배경색만) / 휴가 신청: 내 일정 + 고른 기간 미리보기
│   │   ├── admin/AdminRequestList.jsx # ✅ 승인 관리 목록 틀 (신청자 · 종류별 열 · 사유 · 신청일 · 승인/반려). 좁으면 대기 목록만 사유 숨김(확인 창에서 보임), 처리된 목록은 사유 항상 표시
│   │   ├── admin/AdminLeaveList.jsx   # ✅ 휴가 승인 목록 (기간·유형 열, 같은 날 휴가 인원, 행 강조) / admin/AdminSupplyList.jsx: 품목·수량 열
│   │   ├── admin/DecisionDialog.jsx   # ✅ 승인·반려 확인 창 (신청 사유 전체, 반려 사유 200자)
│   │   ├── admin/RegisteredDocumentList.jsx # ✅ 등록된 규정 문서 목록 (분류·조각 수, 빠진 기본 문서는 "없음") + 삭제 확인 창 (목록의 revision을 보내 그사이 바뀐 문서는 안 지움)
│   │   ├── LeaveBalanceCard.jsx   # 메인: 남은 휴가
│   │   ├── RecentRequests.jsx     # 메인: 최근 신청
│   │   ├── RecentNotices.jsx      # 메인: 최근 공지
│   │   └── ChatWindow.jsx         # 말풍선 목록 + 입력창
│   └── templates/
│       ├── AuthTemplate.jsx       # ✅ 로그인·계정 등록 (가운데 카드 420px)
│       └── MainTemplate.jsx       # ✅ 알약 메뉴 + 헤더 + 본문 (화면 폭 제한 없음)
├── pages/
│   ├── LoginPage.jsx              # ✅
│   ├── DemoLoginPage.jsx          # ✅ 시연용 링크 /demo: 들어오면 데모 직원 계정으로 바로 로그인 → 홈 (`?callbackUrl=/leaves`면 그 화면, 외부 주소는 홈 · 서버에서 꺼져 있으면 안내 + 로그인 화면 버튼)
│   ├── SignupPage.jsx             # ✅ 3단계 진행 상태 · API 호출 (단계·비밀번호는 화면 상태에만)
│   ├── HomePage.jsx
│   ├── LeavePage.jsx              # ✅ 휴가 신청: 폼 + 내 휴가 캘린더 + 내 신청 목록. 서버가 기간 겹침(409)으로 막으면 기간 칸에 안내하고 캘린더 다시 불러옴
│   ├── SupplyPage.jsx
│   ├── NoticePage.jsx             # ✅ 공지 목록 + 상세 2단 (/notices, /notices/:id, 좁은 화면은 하나씩)
│   ├── NoticeFormPage.jsx         # ✅ 공지 작성·수정 2단 (왼쪽 공지 목록 + 폼, 입력 중 나가기 확인, 관리자 전용)
│   ├── AdminApprovalPage.jsx      # ✅ 승인 관리 (관리자 전용): 휴가·비품 탭, 휴가 캘린더, 승인·반려 (승인된 휴가와 겹쳐 409면 반려 안내)
│   ├── PresentationPage.jsx       # ✅ 발표 자료 (/present, 관리자 전용, 메뉴 없음): presentation/deck.html을 들어올 때만 받아 화면 전체 iframe으로 표시
│   ├── AdminDocumentsPage.jsx     # ✅ 규정 문서 (/admin/documents, 관리자 전용): 목록·삭제·등록, 삭제된 파일은 재등록 확인
│   ├── DocumentAutomationPage.jsx # ✅ 문서 초안 작성·편집·저장 (/documents)
│   └── ChatPage.jsx               # ✅ AI 도우미: 답변을 Markdown으로 표시하고 번호 목록의 시작 번호 유지
├── presentation/
│   └── deck.html                  # 발표 자료 (HTML 한 파일, 시연 단계에서 같은 주소의 앱 화면을 열어 보여 줌, 메인 화면 단계는 /demo, 계정 등록·관리자 승인은 새 탭, 직원 단계는 로그인 저장소가 직원이 아니면 /demo?callbackUrl로 다시 로그인). 비밀 정보는 넣지 않음
├── routes/
│   └── AuthGate.jsx               # ✅ ProtectedRoute(로그인 필요, Access Token 만료 전·만료 시 미리 재발급, 확인 중에는 SplashScreen) · GuestRoute(로그인 전 전용) · AdminRoute
├── services/                      # Backend API 호출 (axios). 화면은 결과 { ok, data } / { ok:false, message, fieldErrors }만 봄
│   ├── client.js                  # ✅ axios 인스턴스, 토큰 자동 첨부, 401이면 Refresh Token으로 재발급 후 1회 재시도(실패 시 로그아웃), callApi()로 응답 정리 (VITE_API_URL 없으면 개발에서만 localhost:8080)
│   ├── authService.js             # ✅ login · demoLogin · sendSignupCode · signup · logout
│   ├── leaveRequestService.js     # ✅ 휴가 신청 · 내 목록 · 캘린더용 내 승인·대기 전체 · 상세 · 취소 · 잔여 휴가
│   ├── readAllPages.js            # ✅ 페이지 목록을 끝까지 받아 합치기 (건수 바뀌면 다시 읽기, 상태 여러 개 id로 합치기)
│   ├── supplyRequestService.js    # ✅ 비품 신청 · 내 목록 · 취소
│   ├── noticeBoardService.js      # ✅ 공지 목록 · 상세 · 등록 · 수정 · 삭제 (등록·수정·삭제는 관리자)
│   ├── adminRequestService.js     # ✅ 관리자 휴가·비품 신청 목록(상태별, 전체 조회) · 승인 · 반려
│   └── adminDocumentService.js    # ✅ 규정 문서 목록(GET /api/admin/documents) · 삭제(DELETE, revision 확인) · 기본 문서 3개 표시
├── store/
│   ├── authStore.js               # ✅ 로그인 상태 (zustand, sessionStorage 저장)
│   └── pendingCountStore.js       # ✅ 메뉴 옆 승인 대기 건수 + 승인 관리 탭 숫자 (화면 이동·신청·취소·승인 뒤 refreshPendingCounts)
├── hooks/                         # 공통 커스텀 Hook (화면 없는 로직 재사용)
│   ├── useFieldFocus.js           # ✅ 제출·실패·단계 이동 뒤 오류 칸(없으면 data-autofocus)으로 포커스
│   ├── usePagedList.js            # 목록 조회 + 페이지 이동 + 로딩·오류
│   ├── useSortedList.js           # ✅ 상태별 전체를 받아 화면에서 정렬·페이지 나눔 (서버 정렬이 고정인 관리자 목록)
│   ├── useCalendarMonth.js        # ✅ 캘린더에 보이는 달 (이전·다음·오늘·날짜로 이동)
│   ├── useMountedRef.js           # ✅ 요청이 끝났을 때 화면이 아직 열려 있는지 (떠난 뒤 이동 막기)
│   ├── usePopover.js              # ✅ 버튼으로 여닫는 작은 메뉴 (바깥 클릭·Esc로 닫기, Esc는 처리됨으로 표시해 발표 시연 창이 같이 닫히지 않음)
│   └── useForm.js                 # 입력값 + 검증 오류 관리
├── constants/
│   ├── requestStatus.js           # ✅ 신청 상태 상수 + 한글 이름 (문자열 직접 쓰기 금지)
│   └── routes.js                  # ✅ 화면 주소 ROUTES · callbackUrl 파라미터 (주소 문자열 직접 쓰기 금지)
├── utils/
│   ├── cn.js                      # ✅ 클래스 합치기 (clsx + tailwind-merge)
│   ├── adminRequests.js           # ✅ 승인 화면 문장(버튼 라벨·확인 창 요약·연차 차감 안내) + 정렬 기준
│   ├── leaveCalendar.js           # ✅ 휴가 캘린더 계산 (주 만들기, 막대 배치, 날짜별 인원)
│   ├── authValidation.js          # ✅ 이메일·비밀번호·인증 코드 입력 검증 (Backend DTO 규칙과 같게)
│   ├── noticeValidation.js        # ✅ 공지 제목(100자)·내용(5,000자) 입력 검증
│   ├── leaveValidation.js         # ✅ 휴가 신청 검증·일수 계산 (병가 최대 5일, 내 대기·승인 휴가와 기간 겹침, 서버 409 OVERLAPPING_LEAVE_REQUEST 안내 문구)
│   └── safeRedirect.js            # ✅ 로그인 후 돌아갈 주소 정리 (외부 주소·`//` 경로 차단, 인코딩된 인증 경로도 비교)
├── styles/
│   └── global.css                 # ✅ Tailwind 불러오기 + @theme 디자인 값 + 기본 스타일
├── assets/                        # 이미지 (아이콘은 lucide-react)
├── types.js                       # ✅ 공통 데이터 모양 JSDoc @typedef (Employee, LoginResult, ApiResult)
├── App.jsx                        # 라우트 정의
└── main.jsx
```

> 위 파일 목록은 계획입니다. 실제 파일은 각 담당자가 작업하면서 추가합니다.
> 관리자 승인 화면은 `organisms/admin/`에 둡니다.

### 3.3 규칙

1. **import는 아래 단계만 가능합니다.**
   - pages → templates, organisms, molecules, atoms
   - organisms → molecules, atoms
   - molecules → atoms
   - atoms → 다른 컴포넌트 import 금지 (`utils/cn.js`, `fieldClasses.js` 같은 함수·문자열은 가능)
   - 같은 단계끼리, 또는 위 단계를 import하지 않습니다. (예: molecules에서 organisms import 금지)
2. **API 호출은 pages에서만 합니다.** (`services/` 사용)
   - organisms 이하는 props로 데이터를 받고, 사용자 동작은 `onSubmit`, `onCancel` 같은 콜백 props로 위에 알립니다.
   - 입력값처럼 화면 안에서만 쓰는 상태(`useState`)는 organisms에서 가져도 됩니다.
3. **atoms와 molecules에는 업무 용어를 넣지 않습니다.**
   - `Button`(O), `LeaveSubmitButton`(X)
   - 업무 의미가 생기면 organisms로 올립니다.
4. **새 atom을 만들기 전에 이미 있는지 먼저 확인합니다.** 같은 버튼을 두 번 만들지 않습니다.
5. **파일 이름은 PascalCase**, 컴포넌트 1개당 파일 1개입니다. 스타일은 Tailwind 클래스로 jsx 안에 씁니다. (별도 CSS 파일 없음, 4장 참고)

### 3.4 단계 판단이 헷갈릴 때

```text
더 쪼갤 수 있나?              아니오 → atoms
업무 의미(휴가·비품 등)가 있나? 아니오 → molecules
화면의 한 구역인가?            예     → organisms
배치만 정하고 데이터가 없나?    예     → templates
라우트(URL)와 1:1인가?         예     → pages
```

### 3.5 재사용 규칙

공통 컴포넌트는 **여러 화면에서 수정 없이 가져다 쓸 수 있게** 만듭니다.

#### 1) props 설계

| 규칙 | 설명 |
| --- | --- |
| `variant`, `size`로 모양 변경 | 모양별로 컴포넌트를 따로 만들지 않습니다. (`PrimaryButton`, `DangerButton` X) → `cva`로 정의 |
| `...rest`로 기본 속성 전달 | `onClick`, `disabled`, `type`, `placeholder` 등은 그대로 넘깁니다. |
| `className` 추가 허용 | 바깥에서 클래스를 덧붙일 수 있게 하고, **반드시 `cn()`으로 합칩니다.** (겹치면 바깥 클래스가 이김) |
| 내용은 `children` | 버튼 글자, 카드 내용 등은 `children`으로 받습니다. |
| 기본값 지정 | 자주 쓰는 값은 기본값으로 둡니다. (`cva`의 `defaultVariants`) |

```jsx
import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const buttonVariants = cva('inline-flex items-center justify-center font-semibold', {
  variants: {
    variant: { primary: 'bg-primary text-white', danger: 'border border-border-input text-danger' },
    size: { sm: 'h-9 px-3 text-label', md: 'h-11 px-[18px] text-body' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

// 사용 예: <Button variant="danger" size="sm" onClick={cancel}>취소</Button>
export default function Button({ variant, size, className, children, ...rest }) {
  return (
    <button className={cn(buttonVariants({ variant, size }), className)} {...rest}>
      {children}
    </button>
  );
}
```

#### 2) 스타일

- 컴포넌트 자체에 **바깥 여백(`m-*`)을 넣지 않습니다.** 간격은 사용하는 쪽에서 `gap-*`으로 정합니다.
- 카드는 테두리(`border border-border`)로 구분하고 그림자는 쓰지 않습니다.
- 로딩은 목록·카드 자리에 `Skeleton`, 버튼 안 짧은 처리 중에는 `<Button loading>`을 씁니다. 내용 한가운데 스피너는 띄우지 않습니다.
- 너비는 부모에 맞춥니다. 고정 너비가 필요하면 사용하는 쪽에서 `className`으로 지정합니다.
- 자세한 Tailwind 규칙은 **4장**을 봅니다.

#### 3) 입력 컴포넌트는 controlled 방식

- `Input`, `Select`, `Textarea`는 상태를 갖지 않고 `value`, `onChange`를 밖에서 받습니다.
- 입력값과 오류는 `useForm` 또는 organisms가 관리합니다.

```jsx
<FormField label="이메일" error={errors.email}>
  <Input type="email" name="email" autoComplete="email" maxLength={254} value={values.email} onChange={handleChange} />
</FormField>
```

#### 4) 데이터는 props로, 동작은 콜백으로

- 공통 컴포넌트 안에서 API 호출, 페이지 이동(`navigate`), 전역 상태 변경을 하지 않습니다.
- 결과는 `onSubmit`, `onCancel`, `onPageChange` 같은 콜백으로 위에 알립니다.
- 그래야 같은 컴포넌트를 다른 화면, 다른 API에서도 쓸 수 있습니다.

#### 5) 비슷한 화면은 설정만 다르게

같은 모양이 두 곳 이상이면 하나로 만들고 **설정(props)만 다르게** 넘깁니다.

```jsx
// 휴가 목록과 비품 목록은 같은 DataTable을 쓰고 columns만 다름
const leaveColumns = [
  { key: 'leaveType', label: '종류' },
  { key: 'startDate', label: '시작일' },
  { key: 'status', label: '상태', render: (row) => <StatusBadge status={row.status} /> },
];

<DataTable columns={leaveColumns} rows={leaves} emptyText="신청 내역이 없습니다." />
```

#### 6) 로직 재사용은 Hook으로

화면이 아닌 반복 로직(목록 조회, 페이지 이동, 로딩·오류 처리, 폼 검증)은 `hooks/`의 커스텀 Hook으로 뺍니다.

```jsx
const { items, page, totalPages, loading, error, setPage, reload } = usePagedList(leaveService.getMyLeaves);
```

#### 7) 공통으로 올리는 시점

- 처음에는 **사용하는 화면 가까이(organisms)** 만듭니다.
- **두 번째 화면에서 같은 모양이 필요해지면** 업무 용어를 빼고 atoms·molecules로 옮깁니다.
- 한 번만 쓰는 것을 미리 공통으로 만들지 않습니다.

#### 8) 사용 설명 주석

공통 컴포넌트 파일 맨 위에 **props와 사용 예시**를 JSDoc으로 적습니다. VS Code가 이 주석으로 자동완성을 보여 줍니다.

```jsx
/**
 * 신청 상태 배지
 * @param {object} props
 * @param {'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED'} props.status
 * 사용 예: <StatusBadge status={REQUEST_STATUS.APPROVED} />
 */
```

### 3.6 재사용 컴포넌트 목록

공통 컴포넌트가 **어느 화면에서 쓰이는지** 정리한 표입니다. 수정할 때 영향 받는 화면을 확인하는 데 사용합니다.

| 컴포넌트 | 단계 | 로그인·계정 등록 | 메인 | 휴가 | 비품 | 공지 | 챗봇 | 승인 관리 |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `Button` | atoms | O | O | O | O | O | O | O |
| `Input` | atoms | O | | O | O | O | O | |
| `Select` | atoms | | | O | O | | | O |
| `Textarea` | atoms | | | O | O | O | | O |
| `Badge` | atoms | | O | O | O | O | | O |
| `Card` | atoms | O | O | O | O | O | O | O |
| `Spinner` | atoms | O | | | | | O | |
| `Skeleton` | atoms | | O | O | O | O | | O |
| `FormField` | molecules | O | | O | O | O | | O |
| `PasswordInput` | molecules | O | | | | | | |
| `Stepper` | molecules | O | | | | | | |
| `StatusBadge` | molecules | | O | O | O | | | O |
| `ErrorMessage` | molecules | O | O | O | O | O | O | O |
| `EmptyState` | molecules | | O | O | O | O | | O |
| `PageHeader` | molecules | | | O | O | O | | O |
| `SegmentedControl` | molecules | | | O | | | | O |
| `FilterChips` | molecules | | | O | O | | | O |
| `Pagination` | molecules | | | O | O | O | | O |
| `QuantityInput` | molecules | | | | O | | | |
| `DataTable` | organisms | | O | O | O | | | O |
| `RequestList` | organisms | | | O | O | | | O |
| `AuthTemplate` | templates | O | | | | | | |
| `MainTemplate` | templates | | O | O | O | O | O | O |
| `usePagedList` | hooks | | | O | O | O | | |
| `useMountedRef` | hooks | | | | | O | | |
| `useForm` | hooks | O | | O | O | | | |
| `ConfirmDialog` | molecules | | | | | | | O |
| `ExpandableText` | molecules | | | | | | | O |
| `useSortedList` | hooks | | | | | | | O |
| `LeaveCalendar` | organisms | | | O | | | | O |
| `useCalendarMonth` | hooks | | | O | | | | O |
| `SplashScreen` | molecules | | O | O | O | O | O | O |

> 공통 컴포넌트를 수정할 때는 위 표에서 사용하는 화면을 확인하고, 해당 화면 담당자에게 알립니다.
> props를 바꾸거나 지울 때는 기존 사용처가 깨지지 않게 **추가하는 방식**을 우선합니다.

### 3.7 담당

| 영역 | 담당 |
| --- | --- |
| 기초 세팅, 디자인 값(`@theme`), atoms, molecules, templates, 공통 메뉴·헤더(PillNav, FabNav, AppHeader) | 사빈 님 |
| 로그인, 계정 등록, 휴가 신청, 비품 신청, 공지사항, 관리자 승인 (organisms, pages) | 사빈 님 |
| 메인 화면, AI 챗봇 (organisms, pages) | 수아 님 |

> 공통 컴포넌트(atoms, molecules, templates)는 먼저 만들어 두고 함께 사용합니다.
> 수정이 필요하면 담당자와 협의 후 변경합니다.

## 4. 스타일 가이드 (Tailwind CSS)

### 4.1 구성

| 파일 | 역할 |
| --- | --- |
| `vite.config.js` | `@tailwindcss/vite` 플러그인 (별도 `tailwind.config.js` 없음, v4 방식) |
| `src/styles/global.css` | `@import 'tailwindcss'` + `@theme` 디자인 값 + 기본 스타일(`@layer base`) |
| `src/utils/cn.js` | 클래스 합치기. 우리 `@theme` 이름을 `tailwind-merge`에 등록해 둠 |
| `index.html` | 글꼴(IBM Plex Sans KR) 불러오기, 사이트 설명(`meta description`), JS를 받는 동안 보이는 첫 로딩 화면(값 직접 지정, `SplashScreen`과 같은 모양 유지) |
| `public/favicon.svg` | 브라우저 탭 아이콘. `Logo` 마크와 같은 모양·색(#5b4bd6) |

### 4.2 디자인 값 → 클래스 이름

Tailwind 기본 색·글자 크기·모서리는 **꺼져 있습니다.** 아래 이름만 씁니다.

| 종류 | 클래스 예시 | 값 |
| --- | --- | --- |
| 주요 색 | `bg-primary` `hover:bg-primary-strong` `bg-primary-soft` | #5B4BD6 · #4334B8 · #ECE9FD |
| 배경 | `bg-canvas`(화면) `bg-surface`(카드) `bg-surface-muted`(표 머리, 안내 박스) | #F3F1FC · #FFF · #F7F6FD |
| 테두리 | `border-border`(카드) `border-border-input`(입력) `border-divider`(구분선) | #E6E2F5 · #DCD6F6 · #EEEBF7 |
| 글자 색 | `text-fg`(본문) `text-fg-secondary`(라벨) `text-fg-muted`(보조) | #1D1B2E · #3F3C52 · #6B6880 |
| 오류 | `text-danger` `bg-danger-soft` `border-danger-border` | #B42318 |
| 신청 상태 | `bg-pending-soft text-pending` / `approved` / `rejected` / `canceled` | 시안 "공통 컴포넌트" 참고 |
| 글자 크기 | `text-page-title`(28) `text-auth-title`(24) `text-section-title`(17) `text-button-lg`(15) `text-body`(14) `text-label`(13) `text-caption`(12) | px |
| 모서리 | `rounded-card`(20) `rounded-panel`(16) `rounded-button-lg`(14) `rounded-control`(12) `rounded-button-sm`(10) `rounded-tag`(6) `rounded-full`(칩·배지) | px |
| 간격·크기 | Tailwind 기본 4px 단위: `p-4`=16px, `gap-5`=20px, `h-11`=44px(입력·버튼), `h-9`=36px, `h-12`=48px | |

### 4.3 규칙

1. **색은 `@theme` 이름만 씁니다.** `bg-[#5b4bd6]`처럼 색상 코드를 직접 넣지 않습니다. 필요한 색이 없으면 `global.css`의 `@theme`에 추가하고 시안에도 반영합니다.
2. **크기는 4px 단위 클래스를 먼저 씁니다.** 시안 값이 단위에 안 맞을 때만 공통 컴포넌트 안에서 `px-[18px]`처럼 대괄호 값을 씁니다. pages·organisms에서는 대괄호 값을 피합니다.
3. **`className`을 합칠 땐 항상 `cn()`을 씁니다.** 문자열을 직접 이어 붙이면 `p-2`와 `p-4`가 함께 남아 어느 쪽이 적용될지 보장되지 않습니다.
   ```jsx
   className={cn('h-11 px-4', isActive && 'bg-primary-soft', className)}   // O
   className={`h-11 px-4 ${className}`}                                  // X
   ```
4. **variant가 2개 이상이면 `cva`로 정의합니다.** jsx 안에서 삼항 연산자를 겹쳐 쓰지 않습니다.
5. **상태는 Tailwind 변형으로 표현합니다.** `hover:` `focus:` `disabled:` `aria-invalid:` `not-disabled:` (예: `hover:not-disabled:bg-primary-strong`)
6. **`@apply`는 `global.css`의 기본 스타일에서만 씁니다.** 컴포넌트용 CSS 파일을 따로 만들지 않습니다.
7. **반응형은 모바일 기준 + `sm:` `md:` `lg:`** 로 넓은 화면을 덧붙입니다. (예: `p-6 sm:p-8`)
8. **`@theme`을 바꾸면 `utils/cn.js`의 이름 목록도 함께 바꿉니다.** 글자 크기·모서리 이름을 등록하지 않으면 `cn()`이 `text-caption`을 글자 색으로 오해해 지워 버립니다.
