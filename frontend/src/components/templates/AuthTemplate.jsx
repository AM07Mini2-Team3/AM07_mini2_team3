/**
 * 로그인 · 계정 등록 화면 틀: 연보라 배경 + 가운데 카드(420px)
 * 배치만 담당하고 데이터·API는 다루지 않습니다.
 *
 * @param {object} props
 * @param {string} props.title 카드 제목 (h1)
 * @param {string} [props.description] 제목 아래 안내 문구
 * @param {import('react').ReactNode} props.children 폼
 * @param {import('react').ReactNode} [props.footer] 카드 하단 링크 영역
 *
 * 사용 예:
 * <AuthTemplate title="로그인" description="이메일과 비밀번호를 입력해 주세요." footer={<Link to="/signup">계정 등록</Link>}>
 *   <LoginForm onSubmit={handleLogin} />
 * </AuthTemplate>
 */
export default function AuthTemplate({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-canvas px-5 py-12">
      <main className="flex w-full max-w-[420px] flex-col gap-6 rounded-card border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5 text-section-title font-bold tracking-tight">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <rect width="28" height="28" rx="8" fill="var(--color-primary)" />
              <path d="M8 10l3 9 3-7 3 7 3-9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>WorkHelper</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-auth-title font-bold tracking-tight">{title}</h1>
            {description && <p className="text-body text-fg-muted">{description}</p>}
          </div>
        </div>
        {children}
        {footer && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider pt-[18px] text-label text-fg-secondary">
            {footer}
          </div>
        )}
      </main>
      <p className="text-caption text-fg-muted">사내 임직원 전용 서비스입니다.</p>
    </div>
  );
}
