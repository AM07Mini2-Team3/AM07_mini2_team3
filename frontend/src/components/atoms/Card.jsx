import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const cardVariants = cva('flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface', {
  variants: {
    padding: {
      md: 'p-[22px]',
      lg: 'p-6 sm:p-8',
    },
  },
  defaultVariants: { padding: 'md' },
});

/**
 * 흰 배경 카드 (테두리 1px, 모서리 20, 그림자 없음)
 *
 * @param {object} props
 * @param {'section' | 'div' | 'article' | 'main'} [props.as='section'] 의미에 맞는 태그
 * @param {'md' | 'lg'} [props.padding='md'] md 22px · lg 32px (인증 카드, 좁은 화면 24px)
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 *
 * 사용 예: <Card aria-label="휴가 신청">...</Card>
 */
export default function Card({ as = 'section', padding, className, children, ...rest }) {
  const Tag = as;
  return (
    <Tag className={cn(cardVariants({ padding }), className)} {...rest}>
      {children}
    </Tag>
  );
}
