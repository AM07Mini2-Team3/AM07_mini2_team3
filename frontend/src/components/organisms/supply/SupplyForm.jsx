import { useRef, useState } from 'react';
import { useFieldFocus } from '../../../hooks/useFieldFocus.js';
import {
  getSupplyFormErrors,
  SUPPLY_ITEM_MAX,
  SUPPLY_QUANTITY_MAX,
  SUPPLY_QUANTITY_MIN,
  SUPPLY_REASON_MAX,
} from '../../../utils/supplyValidation.js';
import Button from '../../atoms/Button.jsx';
import Input from '../../atoms/Input.jsx';
import Textarea from '../../atoms/Textarea.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import FormField from '../../molecules/FormField.jsx';
import QuantityInput from '../../molecules/QuantityInput.jsx';

const EMPTY = { itemName: '', quantity: '1', reason: '' };

/**
 * 비품 신청 폼. 입력 검증 후 onSubmit을 호출하고, 결과로 오류 또는 완료 안내를 표시합니다. (API 호출은 페이지가 함)
 * 수량은 입력 중 빈 칸을 허용하려고 문자열로 들고 있다가 제출할 때 숫자로 바꿉니다.
 *
 * @param {object} props
 * @param {(body: { itemName: string, quantity: number, reason: string }) => Promise<import('../../../types.js').ApiResult>} props.onSubmit
 */
export default function SupplyForm({ onSubmit }) {
  const [values, setValues] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [doneMessage, setDoneMessage] = useState('');
  const formRef = useRef(null);
  const requestFocus = useFieldFocus(formRef, { pending });

  const body = { itemName: values.itemName.trim(), quantity: Number(values.quantity), reason: values.reason.trim() };
  const errors = getSupplyFormErrors({ ...values, quantity: body.quantity }); // 빈 칸은 Number('') = 0 → 범위 오류
  const fieldError = (name) => (submitted && errors[name]) || serverErrors[name];

  function update(patch) {
    setValues((previous) => ({ ...previous, ...patch }));
    setServerErrors((previous) => {
      const next = { ...previous };
      Object.keys(patch).forEach((name) => delete next[name]);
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
    const result = await onSubmit(body);
    setPending(false);
    if (result?.ok) {
      setValues(EMPTY);
      setSubmitted(false);
      setDoneMessage(`${body.itemName} ${body.quantity}개 신청을 접수했어요. 처리 결과는 목록에서 확인할 수 있어요.`);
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

      <FormField label="품목명" hint={`${values.itemName.length}/${SUPPLY_ITEM_MAX}자`} error={fieldError('itemName')} required>
        <Input
          name="itemName"
          maxLength={SUPPLY_ITEM_MAX}
          value={values.itemName}
          onChange={handleChange}
          disabled={pending}
          placeholder="예: 27인치 모니터"
          autoComplete="off"
          data-autofocus
        />
      </FormField>

      <FormField label="수량" hint={`${SUPPLY_QUANTITY_MIN}~${SUPPLY_QUANTITY_MAX}개`} error={fieldError('quantity')} required>
        <QuantityInput
          name="quantity"
          min={SUPPLY_QUANTITY_MIN}
          max={SUPPLY_QUANTITY_MAX}
          unit="개"
          value={values.quantity}
          onChange={(quantity) => update({ quantity })}
          disabled={pending}
        />
      </FormField>

      <FormField label="사유" hint={`${values.reason.length}/${SUPPLY_REASON_MAX}자 · 선택`} error={fieldError('reason')}>
        <Textarea
          name="reason"
          rows={3}
          maxLength={SUPPLY_REASON_MAX}
          value={values.reason}
          onChange={handleChange}
          disabled={pending}
          placeholder="예: 듀얼 모니터 작업용"
        />
      </FormField>

      <Button type="submit" block loading={pending}>
        {pending ? '신청 중…' : '비품 신청'}
      </Button>
    </form>
  );
}
