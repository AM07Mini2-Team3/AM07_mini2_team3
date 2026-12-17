import { cn } from '../../utils/cn.js';
import { fieldClasses } from './fieldClasses.js';

/**
 * 여러 줄 입력창
 *
 * @param {object} props
 * @param {number} [props.rows=3]
 * @param {boolean} [props.invalid=false]
 * @param {string} [props.className]
 *
 * 사용 예: <Textarea rows={4} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
 */
export default function Textarea({ rows = 3, invalid = false, className, ...rest }) {
  return (
    <textarea
      rows={rows}
      className={cn(fieldClasses, 'resize-y py-2.5 leading-normal', className)}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      {...rest}
    />
  );
}
