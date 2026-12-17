import Logo from '../atoms/Logo.jsx';

/**
 * 화면 전체를 덮는 첫 로딩 화면 (로고 + 진행 막대)
 * index.html의 #root 안 로딩 화면과 같은 모양이라, JS를 받는 동안 → 로그인 상태 확인 → 첫 화면이 끊기지 않고 이어집니다.
 * 빨리 끝나면 깜빡이지 않도록 0.2초 뒤부터 서서히 나타납니다.
 *
 * @param {object} props
 * @param {string} [props.label='WorkHelper 불러오는 중'] 스크린리더용 문구
 *
 * 사용 예: <SplashScreen label="로그인 상태 확인 중" />
 */
export default function SplashScreen({ label = 'WorkHelper 불러오는 중' }) {
  return (
    <div role="status" aria-label={label} className="flex min-h-dvh items-center justify-center bg-canvas px-5">
      <div className="flex animate-splash-in flex-col items-center gap-5 motion-reduce:animate-none">
        <Logo size={48} className="gap-3 text-page-title text-fg" />
        <div className="h-1 w-32 overflow-hidden rounded-full bg-primary-soft" aria-hidden="true">
          <div className="h-full w-1/3 animate-splash-bar rounded-full bg-primary motion-reduce:w-full motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
