import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../components/atoms/Button.jsx';
import ErrorMessage from '../components/molecules/ErrorMessage.jsx';
import SplashScreen from '../components/molecules/SplashScreen.jsx';
import { CALLBACK_PARAM, ROUTES } from '../constants/routes.js';
import { demoLogin } from '../services/authService.js';
import { useMountedRef } from '../hooks/useMountedRef.js';
import { isLoggedIn, useAuthStore } from '../store/authStore.js';
import { routeKey, safeCallbackPath } from '../utils/safeRedirect.js';

/*
 * 시연용 링크(/demo). 들어오면 데모 직원 계정으로 바로 로그인하고 홈으로 이동합니다.
 * /demo?callbackUrl=/leaves 처럼 주면 로그인 후 그 화면으로 갑니다. (발표 자료가 시연 단계마다 직원 로그인을 다시 맞출 때 씀)
 * 외부 주소·로그인 전용 화면·/demo 자신은 홈으로 바꿉니다. (safeCallbackPath)
 * 다른 계정으로 로그인해 있었다면 이 탭의 로그인 정보만 데모 계정으로 바꿉니다.
 * 이전 로그인을 서버에서 끊지는 않습니다. 발표 화면(/present, 관리자)의 시연 창은 같은 탭의 로그인 저장소를 쓰므로,
 * 여기서 끊으면 발표 화면의 관리자 로그인이 재발급 때 풀리기 때문입니다.
 * 서버에서 데모 로그인을 꺼 두었거나(404) 너무 자주 들어오면(429) 안내를 보여 줍니다.
 * 이때 원래 로그인이 있으면 그대로 두고 홈으로, 없으면 로그인 화면으로 가는 버튼을 보여 줍니다.
 */
export default function DemoLoginPage({ admin = false }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const callback = safeCallbackPath(params.get(CALLBACK_PARAM));
  // /demo 자신으로 돌아오면 같은 화면이 유지돼 로딩에 머무르므로 홈으로
  const target = admin || [ROUTES.ADMIN_DEMO, ROUTES.DEMO].includes(routeKey(callback.split(/[?#]/)[0]))
    ? ROUTES.HOME : callback;
  const saveLogin = useAuthStore((state) => state.login);
  const loggedIn = useAuthStore(isLoggedIn);
  const [error, setError] = useState(null);
  // 개발 모드(StrictMode)에서 effect가 두 번 돌아도 요청은 한 번만 (서버가 호출 횟수를 셈)
  const started = useRef(false);
  // 응답 전에 다른 화면으로 떠났으면 로그인 정보를 바꾸지도, 홈으로 옮기지도 않음
  const mountedRef = useMountedRef();

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    demoLogin(admin).then((result) => {
      if (!mountedRef.current) return;
      if (!result.ok) {
        setError(result.status === 429 ? '잠시 후 다시 시도해 주세요.' : '지금은 데모 계정을 사용할 수 없어요.');
        return;
      }
      saveLogin(result.data);
      navigate(target, { replace: true });
    });
  }, [admin, navigate, saveLogin, mountedRef, target]);

  if (!error) return <SplashScreen label="데모 계정으로 들어가는 중" />;
  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <div className="flex w-full max-w-sm flex-col gap-3">
        <ErrorMessage message={error} />
        {/* 로그인한 상태에서 /login으로 보내면 GuestRoute가 다시 홈으로 돌려보내므로 버튼을 나눔 */}
        {loggedIn ? (
          <Button block onClick={() => navigate(ROUTES.HOME, { replace: true })}>홈으로 돌아가기</Button>
        ) : (
          <Button block onClick={() => navigate(ROUTES.LOGIN, { replace: true })}>로그인 화면으로</Button>
        )}
      </div>
    </div>
  );
}
