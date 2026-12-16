import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import LoginForm from '../components/organisms/LoginForm.jsx';
import AuthTemplate from '../components/templates/AuthTemplate.jsx';
import { CALLBACK_PARAM, ROUTES, withCallback } from '../constants/routes.js';
import { login } from '../services/authService.js';
import { useAuthStore } from '../store/authStore.js';
import { safeCallbackPath } from '../utils/safeRedirect.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const saveLogin = useAuthStore((state) => state.login);
  const callbackUrl = searchParams.get(CALLBACK_PARAM);

  /** 로그인 API → 성공하면 상태 저장 후 원래 가려던 곳으로 이동. 결과는 폼이 오류 표시에 사용 */
  async function handleLogin(form) {
    const result = await login(form);
    if (result.ok) {
      saveLogin(result.data);
      navigate(safeCallbackPath(callbackUrl), { replace: true });
    }
    return result;
  }

  return (
    <AuthTemplate
      title="로그인"
      description="이메일과 비밀번호를 입력해 주세요."
      footer={
        <>
          <span>처음 오셨나요?</span>
          <Link to={withCallback(ROUTES.SIGNUP, callbackUrl)} className="rounded-tag font-semibold">계정 등록</Link>
        </>
      }
    >
      <LoginForm onSubmit={handleLogin} />
    </AuthTemplate>
  );
}
