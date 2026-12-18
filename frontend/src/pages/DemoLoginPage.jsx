import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import SplashScreen from '../components/molecules/SplashScreen.jsx';
import { ROUTES } from '../constants/routes.js';
import { demoLogin } from '../services/authService.js';
import { useAuthStore } from '../store/authStore.js';

/*
 * 시연용 링크(/demo). 들어오면 데모 직원 계정으로 바로 로그인하고 홈으로 이동합니다.
 * 다른 계정으로 로그인해 있었다면 이 탭의 로그인 정보만 데모 계정으로 바꿉니다.
 * 이전 로그인을 서버에서 끊지는 않습니다. 발표 화면(/present, 관리자)의 시연 창은 같은 탭의 로그인 저장소를 쓰므로,
 * 여기서 끊으면 발표 화면의 관리자 로그인이 재발급 때 풀리기 때문입니다.
 * 서버에서 데모 로그인을 꺼 두었거나(404) 너무 자주 들어오면(429) 안내와 로그인 화면 버튼을 보여 줍니다.
 */
export default function DemoLoginPage() {
  const navigate = useNavigate();
  const saveLogin = useAuthStore((state) => state.login);
  const [error, setError] = useState(null);
  // 개발 모드(StrictMode)에서 effect가 두 번 돌아도 요청은 한 번만 (서버가 호출 횟수를 셈)
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    demoLogin().then((result) => {
      if (!result.ok) {
        setError(result.status === 429 ? '잠시 후 다시 시도해 주세요.' : '지금은 데모 계정을 사용할 수 없어요.');
        return;
      }
      saveLogin(result.data);
      navigate(ROUTES.HOME, { replace: true });
    });
  }, [navigate, saveLogin]);

  if (!error) return <SplashScreen label="데모 계정으로 들어가는 중" />;
  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <div className="flex w-full max-w-sm flex-col gap-3">
        <ErrorMessage message={error} />
        <Button block onClick={() => navigate(ROUTES.LOGIN, { replace: true })}>로그인 화면으로</Button>
      </div>
    </div>
  );
}
