import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn.js';

const avatarVariants = cva('flex flex-none items-center justify-center bg-primary-soft text-body font-bold text-primary', {
  variants: {
    size: { sm: 'size-8', md: 'size-9' },
    shape: { circle: 'rounded-full', square: 'rounded-button-sm' },
  },
  defaultVariants: { size: 'md', shape: 'circle' },
});

/**
 * @param {'sm' | 'md'} [props.size='md'] sm 32px · md 36px
 * @param {'circle' | 'square'} [props.shape='circle']
 */
export default function Avatar({ size, shape, className, children }) {
  return <div className={cn(avatarVariants({ size, shape }), className)}>{children}</div>;
}