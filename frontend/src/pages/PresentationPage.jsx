import { useEffect, useRef, useState } from 'react';
import Button from '../components/atoms/Button.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import SplashScreen from '../components/molecules/SplashScreen.jsx';

/*
 * 발표 자료 (/present, 관리자 전용 · 사이드바 메뉴 없음)
 * src/presentation/deck.html을 이 화면에 들어올 때만 따로 받아(코드 분할) 화면 전체 iframe으로 띄웁니다.
 * 같은 출처(blob) 문서라 발표 자료의 시연 창이 이 앱 주소를 그대로 씁니다.
 *
 * 주의
 * - 관리자 확인은 화면에서만 합니다. 발표 자료에는 비밀 정보를 넣지 않습니다.
 * - 같은 탭이라 로그인 정보(sessionStorage)를 시연 창과 함께 씁니다. 시연에서 직원으로 로그인한 뒤
 *   이 주소를 새로고침하면 관리자가 아니라 홈으로 이동합니다. 발표 중에는 새로고침하지 않습니다.
 * - 발표 자료 원본을 고치면 deck.html도 같이 바꿉니다.
 */
export default function PresentationPage() {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    let alive = true;
    let url = null;
    import('../presentation/deck.html?raw')
      .then(({ default: html }) => {
        if (!alive) return;
        url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        setSrc(url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attempt]);

  useEffect(() => {
    const previous = document.title;
    document.title = '발표 자료 · WorkHelper';
    return () => {
      document.title = previous;
    };
  }, []);

  if (failed) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-5">
        <ErrorMessage message="발표 자료를 불러오지 못했어요." />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  }
  if (!src) return <SplashScreen label="발표 자료 불러오는 중" />;

  return (
    <iframe
      ref={frameRef}
      title="WorkHelper 발표 자료"
      src={src}
      allow="fullscreen"
      className="fixed inset-0 h-dvh w-full border-0 bg-canvas"
      // 바로 방향키로 넘길 수 있게 발표 자료에 포커스
      onLoad={() => frameRef.current?.contentWindow?.focus()}
    />
  );
}
