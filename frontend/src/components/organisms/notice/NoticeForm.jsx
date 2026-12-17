import { useEffect, useRef, useState } from 'react';
import { useFieldFocus } from '../../../hooks/useFieldFocus.js';
import { getNoticeFormErrors, NOTICE_CONTENT_MAX, NOTICE_TITLE_MAX } from '../../../utils/noticeValidation.js';
import Button from '../../atoms/Button.jsx';
import Input from '../../atoms/Input.jsx';
import Textarea from '../../atoms/Textarea.jsx';
import ErrorMessage from '../../molecules/ErrorMessage.jsx';
import FormField from '../../molecules/FormField.jsx';

const EMPTY = { title: '', content: '', pinned: false };

/**
 * 공지 등록·수정 폼 (관리자). 입력 검증 후 onSubmit을 호출하고, 실패하면 오류를 표시합니다.
 * 성공 후 이동은 페이지가 합니다.
 *
 * @param {object} props
 * @param {{ title: string, content: string, pinned: boolean }} [props.initialValues] 수정할 때 기존 값
 * @param {string} props.submitLabel 예: '공지 등록'
 * @param {(body: { title: string, content: string, pinned: boolean }) => Promise<import('../../../types.js').ApiResult>} props.onSubmit
 * @param {() => void} props.onCancel
 * @param {(dirty: boolean) => void} [props.onDirtyChange] 처음 값과 달라졌는지 알려 줌 (페이지가 나가기 전 확인에 사용)
 */
export default function NoticeForm({ initialValues = EMPTY, submitLabel, onSubmit, onCancel, onDirtyChange }) {
  const [values, setValues] = useState(initialValues);
  const dirty =
    values.title !== initialValues.title || values.content !== initialValues.content || values.pinned !== initialValues.pinned;

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const formRef = useRef(null);
  const requestFocus = useFieldFocus(formRef, { pending });

  const errors = getNoticeFormErrors(values);
  const fieldError = (name) => (submitted && errors[name]) || serverErrors[name];

  function update(patch) {
    setValues((previous) => ({ ...previous, ...patch }));
    setServerErrors((previous) => {
      const next = { ...previous };
      Object.keys(patch).forEach((name) => delete next[name]);
      return next;
    });
    setFormError('');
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
    const result = await onSubmit({ title: values.title.trim(), content: values.content.trim(), pinned: values.pinned });
    if (result?.ok) return; // 페이지가 상세로 이동
    setPending(false);
    setFormError(result?.message ?? '');
    setServerErrors(result?.fieldErrors ?? {});
  }

  return (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={formError} />

      <FormField label="제목" hint={`${values.title.length}/${NOTICE_TITLE_MAX}자`} error={fieldError('title')} required>
        <Input
          name="title"
          maxLength={NOTICE_TITLE_MAX}
          value={values.title}
          onChange={handleChange}
          disabled={pending}
          placeholder="예: 연말 휴가 신청 마감 안내"
          autoComplete="off"
          data-autofocus
        />
      </FormField>

      <FormField
        label="내용"
        hint={`${values.content.length.toLocaleString()}/${NOTICE_CONTENT_MAX.toLocaleString()}자`}
        error={fieldError('content')}
        required
      >
        <Textarea
          name="content"
          rows={12}
          maxLength={NOTICE_CONTENT_MAX}
          value={values.content}
          onChange={handleChange}
          disabled={pending}
          placeholder="공지 내용을 입력해 주세요. 줄바꿈은 그대로 보입니다."
        />
      </FormField>

      <label className="flex cursor-pointer items-center gap-2.5 self-start text-body">
        <input
          type="checkbox"
          name="pinned"
          checked={values.pinned}
          onChange={(event) => update({ pinned: event.target.checked })}
          disabled={pending}
          className="size-4.5 cursor-pointer accent-primary"
        />
        상단에 고정
        <span className="text-caption text-fg-muted">목록 맨 위에 보여요</span>
      </label>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>취소</Button>
        <Button type="submit" loading={pending}>{pending ? '저장 중…' : submitLabel}</Button>
      </div>
    </form>
  );
}
