import { useRef, useState } from 'react';
import { LEAVE_TYPE_LABEL } from '../../../constants/leaveType.js';
import { useFieldFocus } from '../../../hooks/useFieldFocus.js';
import { formatDays } from '../../../utils/dateFormat.js';
import {
  getLeaveFormErrors,
  getLeavePeriodIssue,
  LEAVE_REASON_MAX,
  leavePeriodField,
  leaveDays,
  SICK_LEAVE_MAX_DAYS,
  todayIso,
} from '../../../utils/leaveValidation.js';
import Button from '../../atoms/Button.jsx';
import Input from '../../atoms/Input.jsx';
import Textarea from '../../atoms/Textarea.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import FormField from '../../molecules/FormField.jsx';
import SegmentedControl from '../../molecules/SegmentedControl.jsx';

/** 백엔드 LeaveType 순서 */
const TYPE_OPTIONS = [
  { value: 'ANNUAL', label: LEAVE_TYPE_LABEL.ANNUAL, hint: '평일 기준' },
  { value: 'HALF', label: LEAVE_TYPE_LABEL.HALF, hint: '0.5일' },
  { value: 'SICK', label: LEAVE_TYPE_LABEL.SICK, hint: '차감 없음' },
];

const EMPTY = { type: 'ANNUAL', startDate: '', endDate: '', reason: '' };

/** 바꾸면 기간이 달라지는 입력. 이 중 하나라도 바뀌면 기간 칸의 서버 오류(겹침 409 등)는 더 이상 맞지 않음 */
const PERIOD_INPUTS = ['type', 'startDate', 'endDate'];
const PERIOD_ERROR_FIELDS = ['startDate', 'endDate'];

/**
 * 휴가 신청 폼. 입력 검증 후 onSubmit을 호출하고, 결과로 오류 또는 완료 안내를 표시합니다. (API 호출은 페이지가 함)
 * 반차는 하루 단위라 종료일을 시작일과 같게 맞추고 잠급니다.
 *
 * @param {object} props
 * @param {number | null} [props.remaining] 잔여 휴가 일수 (불러오지 못했으면 null → 제출 전 잔여 확인 생략, 서버가 확인)
 * @param {(body: { type: string, startDate: string, endDate: string, reason: string }) => Promise<import('../../../types.js').ApiResult>} props.onSubmit
 * @param {(period: { startDate: string, endDate: string }) => void} [props.onPeriodChange] 시작일·종료일이 바뀔 때 (캘린더 미리보기용)
 * @param {{ type: string, status: string, startDate: string, endDate: string }[] | null} [props.existingLeaves]
 *   내 대기·승인 휴가. 고른 기간과 겹치면 바로 안내하고 신청을 막음.
 *   null이면 지금 목록을 믿을 수 없음(불러오는 중·실패) → 겹침 검사를 하지 않음 (취소한 휴가로 잘못 막지 않게)
 * @param {boolean} [props.checkingLeaves] 휴가 목록을 다시 불러오는 중 → 그동안 신청 버튼을 잠시 막음 (방금 낸 신청과 중복 방지)
 */
export default function LeaveForm({ remaining = null, onSubmit, onPeriodChange, existingLeaves = null, checkingLeaves = false }) {
  const [values, setValues] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [doneMessage, setDoneMessage] = useState('');
  const formRef = useRef(null);
  const requestFocus = useFieldFocus(formRef, { pending });

  const half = values.type === 'HALF';
  const sick = values.type === 'SICK';
  // 병가 일수 초과·기간 겹침은 제출 전이라도 날짜를 다 고르면 바로 알려 줌 (반차는 시작일 칸, 그 외 종료일 칸)
  const periodIssue = getLeavePeriodIssue(values, existingLeaves);
  const periodField = leavePeriodField(values.type);
  const errors = getLeaveFormErrors(values, remaining, periodIssue);
  const days = leaveDays(values);
  const fieldError = (name) => (submitted && errors[name]) || serverErrors[name] || (name === periodField && periodIssue) || undefined;
  const overlapUnchecked = existingLeaves == null && !checkingLeaves && Boolean(values.startDate && values.endDate);

  function changeValues(next) {
    setValues(next);
    if (next.startDate !== values.startDate || next.endDate !== values.endDate) {
      onPeriodChange?.({ startDate: next.startDate, endDate: next.endDate });
    }
  }

  function update(patch) {
    const next = { ...values, ...patch };
    // 반차는 종료일 = 시작일
    if (next.type === 'HALF') next.endDate = next.startDate;
    changeValues(next);
    // 고친 칸의 서버 오류는 지움. 기간이 바뀌면 시작일·종료일 오류를 함께 지움
    // (예: 겹침 오류가 종료일 칸에 있는데 시작일만 고쳐도 겹침이 풀릴 수 있음, 반차로 바꾸면 종료일 칸이 잠김)
    const cleared = Object.keys(patch);
    if (cleared.some((name) => PERIOD_INPUTS.includes(name))) cleared.push(...PERIOD_ERROR_FIELDS);
    setServerErrors((previous) => {
      const next = { ...previous };
      cleared.forEach((name) => delete next[name]);
      return next;
    });
    setFormError('');
    setDoneMessage('');
  }

  const handleChange = (event) => update({ [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    requestFocus();
    if (pending || Object.keys(errors).length) return;

    setPending(true);
    setFormError('');
    setServerErrors({});
    const body = { ...values, reason: values.reason.trim() };
    const result = await onSubmit(body);
    setPending(false);
    if (result?.ok) {
      changeValues(EMPTY);
      setSubmitted(false);
      setDoneMessage(`${LEAVE_TYPE_LABEL[body.type]} 신청을 접수했어요. 승인되면 잔여 휴가에서 차감됩니다.`);
      return;
    }
    setFormError(result?.message ?? '');
    setServerErrors(result?.fieldErrors ?? {});
  }

  return (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={formError} />
      <p role="status" className={doneMessage ? 'rounded-control bg-approved-soft px-3.5 py-3 text-label text-approved' : 'sr-only'}>
        {doneMessage}
      </p>

      <SegmentedControl
        label="휴가 유형"
        name="type"
        options={TYPE_OPTIONS}
        value={values.type}
        onChange={(type) => update({ type })}
        error={fieldError('type')}
        disabled={pending}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="시작일" error={fieldError('startDate')} required>
          <Input type="date" name="startDate" min={todayIso()} value={values.startDate} onChange={handleChange} disabled={pending} data-autofocus />
        </FormField>
        <FormField
          label="종료일"
          hint={half ? '반차는 시작일과 같은 날입니다.' : sick ? `병가는 최대 ${SICK_LEAVE_MAX_DAYS}일(주말 포함)까지 신청할 수 있어요.` : undefined}
          error={fieldError('endDate')}
          required
        >
          <Input
            type="date"
            name="endDate"
            min={values.startDate || todayIso()}
            value={values.endDate}
            onChange={handleChange}
            disabled={pending || half}
          />
        </FormField>
        {overlapUnchecked && (
          <p className="text-caption text-fg-muted sm:col-span-2">휴가 일정을 불러오지 못해 이미 신청한 휴가와 겹치는지는 확인하지 못했어요.</p>
        )}
      </div>

      <FormField label="사유" hint={`${values.reason.length}/${LEAVE_REASON_MAX}자 · 선택`} error={fieldError('reason')}>
        <Textarea name="reason" rows={3} maxLength={LEAVE_REASON_MAX} value={values.reason} onChange={handleChange} disabled={pending} placeholder="예: 가족 행사" />
      </FormField>

      <dl className="flex items-center justify-between rounded-control bg-surface-muted px-3.5 py-3 text-label">
        <dt className="text-fg-muted">차감 예정</dt>
        <dd className="font-semibold text-fg">
          {values.startDate && values.endDate ? formatDays(days) : '-'}
          {remaining != null && <span className="ml-2 font-normal text-fg-muted">잔여 {formatDays(remaining)}</span>}
        </dd>
      </dl>

      <Button type="submit" block loading={pending} disabled={checkingLeaves}>
        {pending ? '신청 중…' : checkingLeaves ? '휴가 일정 확인 중…' : '휴가 신청'}
      </Button>
    </form>
  );
}
