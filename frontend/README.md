# WorkHelper Frontend

사내 업무 도우미 WorkHelper의 Frontend입니다. (React 19 + Vite)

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

## 2. 기술 스택

| 구분 | 기술 |
| --- | --- |
| UI | React 19 |
| 빌드 | Vite 7 |
| 라우팅 | react-router-dom 7 |
| 상태 관리 | zustand 5 |
| HTTP | axios |
| 코드 검사 | ESLint 9 |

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
| **templates** | 화면의 뼈대(배치)만 정함. 실제 데이터 없음 | 사이드바+헤더+본문 레이아웃 |
| **pages** | 라우트 1개 = 페이지 1개. 데이터를 불러와 organisms에 전달 | 로그인 페이지, 휴가 신청 페이지 |

### 3.2 폴더 구조

```text
src/
├── components/
│   ├── atoms/
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   ├── Select.jsx
│   │   ├── Textarea.jsx
│   │   ├── Badge.jsx
│   │   └── Spinner.jsx
│   ├── molecules/
│   │   ├── FormField.jsx          # 라벨 + 입력 + 오류 메시지
│   │   ├── StatusBadge.jsx        # 신청 상태(대기/승인/반려/취소) 배지
│   │   ├── Pagination.jsx
│   │   ├── ErrorMessage.jsx
│   │   ├── NavItem.jsx            # 사이드바 메뉴 1개
│   │   ├── ChatBubble.jsx         # 챗봇 말풍선 1개
│   │   └── ChatInput.jsx          # 질문 입력창 + 전송 버튼
│   ├── organisms/
│   │   ├── Sidebar.jsx
│   │   ├── Header.jsx
│   │   ├── LoginForm.jsx
│   │   ├── SignupForm.jsx         # 계정 등록 (최초 1회)
│   │   ├── DataTable.jsx          # 공통 표 (열 정보를 props로 받음) - 휴가·비품 목록 공용
│   │   ├── LeaveRequestForm.jsx
│   │   ├── SupplyRequestForm.jsx
│   │   ├── LeaveBalanceCard.jsx   # 메인: 남은 휴가
│   │   ├── RecentRequests.jsx     # 메인: 최근 신청
│   │   ├── RecentNotices.jsx      # 메인: 최근 공지
│   │   └── ChatWindow.jsx         # 말풍선 목록 + 입력창
│   └── templates/
│       ├── AuthTemplate.jsx       # 로그인·계정 등록 (가운데 카드)
│       └── MainTemplate.jsx       # 사이드바 + 헤더 + 본문
├── pages/
│   ├── LoginPage.jsx
│   ├── SignupPage.jsx
│   ├── HomePage.jsx
│   ├── LeavePage.jsx
│   ├── SupplyPage.jsx
│   └── ChatPage.jsx
├── services/                      # Backend API 호출 (axios)
├── store/                         # 전역 상태 (zustand, 로그인 정보)
├── hooks/                         # 공통 커스텀 Hook (화면 없는 로직 재사용)
│   ├── usePagedList.js            # 목록 조회 + 페이지 이동 + 로딩·오류
│   └── useForm.js                 # 입력값 + 검증 오류 관리
├── styles/                        # 공통 CSS 변수, 기본 스타일
├── assets/                        # 이미지, 아이콘
├── App.jsx                        # 라우트 정의
└── main.jsx
```

> 위 파일 목록은 계획입니다. 실제 파일은 각 담당자가 작업하면서 추가합니다.
> 공지·관리자 승인 화면(후순위)도 같은 규칙으로 추가합니다.

### 3.3 규칙

1. **import는 아래 단계만 가능합니다.**
   - pages → templates, organisms, molecules, atoms
   - organisms → molecules, atoms
   - molecules → atoms
   - atoms → 다른 컴포넌트 import 금지
   - 같은 단계끼리, 또는 위 단계를 import하지 않습니다. (예: molecules에서 organisms import 금지)
2. **API 호출은 pages에서만 합니다.** (`services/` 사용)
   - organisms 이하는 props로 데이터를 받고, 사용자 동작은 `onSubmit`, `onCancel` 같은 콜백 props로 위에 알립니다.
   - 입력값처럼 화면 안에서만 쓰는 상태(`useState`)는 organisms에서 가져도 됩니다.
3. **atoms와 molecules에는 업무 용어를 넣지 않습니다.**
   - `Button`(O), `LeaveSubmitButton`(X)
   - 업무 의미가 생기면 organisms로 올립니다.
4. **새 atom을 만들기 전에 이미 있는지 먼저 확인합니다.** 같은 버튼을 두 번 만들지 않습니다.
5. **파일 이름은 PascalCase**, 컴포넌트 1개당 파일 1개입니다. 스타일이 필요하면 같은 이름의 CSS 파일을 옆에 둡니다. (`Button.jsx` + `Button.css`)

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
| `variant`, `size`로 모양 변경 | 모양별로 컴포넌트를 따로 만들지 않습니다. (`PrimaryButton`, `DangerButton` X) |
| `...rest`로 기본 속성 전달 | `onClick`, `disabled`, `type`, `placeholder` 등은 그대로 넘깁니다. |
| `className` 추가 허용 | 바깥에서 스타일을 덧붙일 수 있게 합니다. |
| 내용은 `children` | 버튼 글자, 카드 내용 등은 `children`으로 받습니다. |
| 기본값 지정 | 자주 쓰는 값은 기본값으로 둡니다. (`variant = 'primary'`) |

```jsx
// 사용 예: <Button variant="danger" size="sm" onClick={cancel}>취소</Button>
export default function Button({ variant = 'primary', size = 'md', className = '', children, ...rest }) {
  return (
    <button className={`btn btn--${variant} btn--${size} ${className}`} {...rest}>
      {children}
    </button>
  );
}
```

#### 2) 스타일

- 컴포넌트 자체에 **바깥 여백(`margin`)을 넣지 않습니다.** 간격은 사용하는 쪽에서 정합니다.
- 색·간격·모서리·그림자는 `styles/`의 **CSS 변수**만 사용합니다. 색상 코드를 직접 쓰지 않습니다.
  ```css
  .btn--primary { background: var(--color-primary); }   /* O */
  .btn--primary { background: #624bff; }                /* X */
  ```
- 너비는 부모에 맞춥니다. 고정 너비가 필요하면 사용하는 쪽에서 `className`으로 지정합니다.

#### 3) 입력 컴포넌트는 controlled 방식

- `Input`, `Select`, `Textarea`는 상태를 갖지 않고 `value`, `onChange`를 밖에서 받습니다.
- 입력값과 오류는 `useForm` 또는 organisms가 관리합니다.

```jsx
<FormField label="사번" error={errors.employeeNo}>
  <Input name="employeeNo" value={values.employeeNo} onChange={handleChange} />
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

공통 컴포넌트 파일 맨 위에 **props와 사용 예시**를 적습니다. 다른 담당자가 파일을 열자마자 쓸 수 있게 합니다.

```jsx
/**
 * 신청 상태 배지
 * @param status 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED'
 * 사용 예: <StatusBadge status="APPROVED" />
 */
```

### 3.6 재사용 컴포넌트 목록

공통 컴포넌트가 **어느 화면에서 쓰이는지** 정리한 표입니다. 수정할 때 영향 받는 화면을 확인하는 데 사용합니다.

| 컴포넌트 | 단계 | 로그인·계정 등록 | 메인 | 휴가 | 비품 | 챗봇 |
| --- | --- | :---: | :---: | :---: | :---: | :---: |
| `Button` | atoms | O | O | O | O | O |
| `Input` | atoms | O | | O | O | O |
| `Select` | atoms | | | O | O | |
| `Textarea` | atoms | | | O | O | |
| `Badge` | atoms | | O | O | O | |
| `Spinner` | atoms | O | O | O | O | O |
| `FormField` | molecules | O | | O | O | |
| `StatusBadge` | molecules | | O | O | O | |
| `Pagination` | molecules | | | O | O | |
| `ErrorMessage` | molecules | O | O | O | O | O |
| `DataTable` | organisms | | O | O | O | |
| `AuthTemplate` | templates | O | | | | |
| `MainTemplate` | templates | | O | O | O | O |
| `usePagedList` | hooks | | | O | O | |
| `useForm` | hooks | O | | O | O | |

> 공통 컴포넌트를 수정할 때는 위 표에서 사용하는 화면을 확인하고, 해당 화면 담당자에게 알립니다.
> props를 바꾸거나 지울 때는 기존 사용처가 깨지지 않게 **추가하는 방식**을 우선합니다.

### 3.7 담당

| 영역 | 담당 |
| --- | --- |
| 기초 세팅, atoms, molecules, templates, Sidebar, Header | 사빈 |
| 로그인, 계정 등록, 휴가 신청, 비품 신청 (organisms, pages) | 사빈 |
| 메인 화면, AI 챗봇 (organisms, pages) | 수아 |

> 공통 컴포넌트(atoms, molecules, templates)는 먼저 만들어 두고 함께 사용합니다.
> 수정이 필요하면 담당자와 협의 후 변경합니다.
