import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Stepper from '../components/molecules/Stepper.jsx';
import SignupCodeForm from '../components/organisms/SignupCodeForm.jsx';
import SignupComplete from '../components/organisms/SignupComplete.jsx';
import SignupInfoForm from '../components/organisms/SignupInfoForm.jsx';
import AuthTemplate from '../components/templates/AuthTemplate.jsx';
import { CALLBACK_PARAM, loginPath } from '../constants/routes.js';
import { sendSignupCode, signup } from '../services/authService.js';

const STEP = { INFO: 0, CODE: 1, DONE: 2 };
const STEP_LABELS = ['정보 입력', '인증 코드 입력', '완료'];
/** 서버가 이 칸들의 오류를 보내면 1단계로 돌아가 해당 칸에 표시 */
const INFO_FIELDS = ['email', 'name', 'password', 'passwordConfirm'];

/*
 * 계정 등록 3단계 (docs/4.API_설계서.md 4장)
 * 단계와 1단계 입력값은 화면 상태에만 둡니다. 비밀번호를 URL·storage에 남기지 않기 위해서이며,
 * 새로고침하면 1단계부터 다시 시작합니다.
 */
export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // 로그인 화면에서 넘어온 callbackUrl을 로그인으로 돌아갈 때 그대로 전달 (없으면 로그인 후 홈)
  const backToLogin = loginPath(searchParams.get(CALLBACK_PARAM));
  const [step, setStep] = useState(STEP.INFO);
  const [info, setInfo] = useState(null); // 코드 요청에 쓴 1단계 값 (2단계 등록 요청에 함께 보냄)
  const [infoError, setInfoError] = useState(null); // 2단계에서 받은 1단계 칸 오류
  const [codeMeta, setCodeMeta] = useState({ notice: '', expiresIn: 600, resendAfter: 60 });
  const [moved, setMoved] = useState(false); // 사용자가 단계를 옮긴 뒤에만 포커스 이동

  function goTo(nextStep) {
    setMoved(true);
    setStep(nextStep);
  }

  /** 1단계 칸 오류면 1단계로 돌아가 표시 */
  function returnToInfoIfNeeded(result) {
    const fields = result.fieldErrors ?? {};
    if (Object.keys(fields).some((name) => INFO_FIELDS.includes(name))) {
      setInfoError({ message: result.message, fieldErrors: fields });
      goTo(STEP.INFO);
    }
  }

  async function requestCode(form) {
    const result = await sendSignupCode({ email: form.email, name: form.name });
    if (result.ok) {
      setCodeMeta({
        notice: result.message,
        expiresIn: result.data?.expiresIn ?? 600,
        resendAfter: result.data?.resendAfter ?? 60,
      });
    }
    return result;
  }

  async function handleInfoSubmit(form) {
    const result = await requestCode(form);
    if (result.ok) {
      setInfo(form);
      setInfoError(null);
      goTo(STEP.CODE);
    }
    return result;
  }

  async function handleResend() {
    const result = await requestCode(info);
    if (!result.ok) returnToInfoIfNeeded(result);
    return result;
  }

  async function handleSignup(verificationCode) {
    const result = await signup({ ...info, verificationCode });
    if (result.ok) {
      setInfo(null); // 비밀번호를 화면 상태에 남기지 않음
      goTo(STEP.DONE);
    } else {
      returnToInfoIfNeeded(result);
    }
    return result;
  }

  function handleEditInfo() {
    setInfoError(null);
    goTo(STEP.INFO);
  }

  return (
    <AuthTemplate
      title="계정 등록"
      description="사내 이메일로 받은 인증 코드를 확인해 계정을 등록합니다."
      footer={
        <>
          <span>이미 계정이 있나요?</span>
          <Link to={backToLogin} className="rounded-tag font-semibold">로그인</Link>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {/* 완료 단계에서는 세 단계 모두 완료로 표시 */}
        <Stepper steps={STEP_LABELS} current={step === STEP.DONE ? STEP_LABELS.length : step} />

        {step === STEP.INFO && (
          <SignupInfoForm
            initialValues={info ?? undefined}
            initialError={infoError ?? undefined}
            autoFocus={moved}
            onSubmit={handleInfoSubmit}
          />
        )}
        {step === STEP.CODE && (
          <SignupCodeForm
            email={info.email}
            notice={codeMeta.notice}
            expiresIn={codeMeta.expiresIn}
            resendAfter={codeMeta.resendAfter}
            onSubmit={handleSignup}
            onResend={handleResend}
            onEdit={handleEditInfo}
          />
        )}
        {step === STEP.DONE && <SignupComplete onLogin={() => navigate(backToLogin, { replace: true })} />}
      </div>
    </AuthTemplate>
  );
}
