import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/*
 * tailwind-merge에 우리 @theme 이름을 알려 줍니다.
 * 알려 주지 않으면 text-caption(글자 크기)을 글자 색으로 오해해서
 * text-caption과 text-fg가 함께 있을 때 하나를 지워 버립니다.
 * styles/global.css의 @theme을 바꾸면 여기도 같이 바꿉니다.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['page-title', 'auth-title', 'section-title', 'button-lg', 'body', 'label', 'caption'],
      radius: ['card', 'panel', 'button-lg', 'control', 'button-sm', 'tag'],
    },
  },
});

/**
 * 클래스 이름 합치기. 조건부 클래스(clsx) + 충돌 정리(tailwind-merge)
 * 같은 속성이 겹치면 뒤에 쓴 클래스가 이깁니다. → 컴포넌트가 받은 className으로 기본 스타일을 덮을 수 있음
 *
 * 사용 예: cn('h-11 px-4', isActive && 'bg-primary-soft', className)
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
