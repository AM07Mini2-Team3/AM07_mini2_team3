import { useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { logout } from '../../services/authService.js';
import { ROUTES } from '../../constants/routes.js';
import { usePopover } from '../../hooks/usePopover.js';
import { cn } from '../../utils/cn.js';
import Avatar from '../atoms/Avatar.jsx';
import Icon from '../atoms/Icon.jsx';

const PLACEMENTS = {
  // top: 버튼 폭에 맞춰 위로 열림 (넘치면 가로 스크롤이 생기므로 폭을 고정하지 않음)
  top: 'inset-x-0 bottom-full mb-2',
  right: 'bottom-0 left-full ml-3 w-60',
  // bottom: 헤더 오른쪽 끝에서 아래로 열림 (모바일)
  bottom: 'right-0 top-full mt-2 w-60',
};

/**
 * 내 계정 버튼 + 로그아웃 메뉴
 *
 * @param {boolean} [props.compact=false] 아바타만 보이는 동그란 버튼 (아이콘 메뉴용)
 * @param {'top' | 'right' | 'bottom'} [props.placement='top'] 메뉴가 열리는 방향
 */
export default function UserMenu({ compact = false, placement = 'top', className }) {
  const navigate = useNavigate();
  const employee = useAuthStore((s) => s.employee);
  const { open, toggle, close, rootRef, triggerRef } = usePopover();
  const panelId = useId();

  const name = employee?.name ?? '사용자';
  const meta = [employee?.departmentName, employee?.position].filter(Boolean).join(' · ');

  // 서버 로그아웃(Refresh Token 폐기) + 로컬 상태 정리
  const handleLogout = () => {
    close();
    logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={compact ? `${name} 계정 메뉴` : undefined}
        onClick={toggle}
        className={cn(
          'flex cursor-pointer items-center text-left',
          compact
            ? 'size-11 justify-center rounded-full hover:bg-surface-muted'
            : 'w-full gap-3 rounded-control p-2 hover:bg-surface-muted',
        )}
      >
        <Avatar>{name[0]}</Avatar>
        {!compact && (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{name}</span>
              {meta && <span className="truncate text-caption text-fg-muted">{meta}</span>}
            </span>
            <Icon name="more" className="text-fg-muted" />
          </>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className={cn(
            'absolute z-40 flex flex-col rounded-panel border border-border bg-surface p-1.5 shadow-lg',
            PLACEMENTS[placement],
          )}
        >
          <div className="flex items-center gap-3 border-b border-divider px-3 pb-3 pt-2">
            <Avatar>{name[0]}</Avatar>
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold">{name}</span>
              {meta && <span className="truncate text-caption text-fg-muted">{meta}</span>}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 flex min-h-10 cursor-pointer items-center gap-2.5 rounded-button-sm px-3 text-danger hover:bg-surface-muted"
          >
            <Icon name="logout" />
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}
