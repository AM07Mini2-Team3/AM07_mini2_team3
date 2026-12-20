import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { logout } from '../../services/authService.js';
import { ROUTES } from '../../constants/routes.js';
import { usePopover } from '../../hooks/usePopover.js';
import { cn } from '../../utils/cn.js';
import Avatar from '../atoms/Avatar.jsx';
import Icon from '../atoms/Icon.jsx';

const PLACEMENTS = {
  // right: 알약 메뉴(PillNav) 아래 아바타에서 오른쪽으로 열림 (데스크톱)
  right: 'bottom-0 left-full ml-3 w-60',
  // bottom: 헤더 오른쪽 끝 아바타에서 아래로 열림 (모바일)
  bottom: 'right-0 top-full mt-2 w-60',
};

/**
 * 내 계정 버튼(동그란 아바타) + 로그아웃 메뉴
 *
 * @param {'right' | 'bottom'} props.placement 메뉴가 열리는 방향
 */
export default function UserMenu({ placement, className }) {
  const navigate = useNavigate();
  const employee = useAuthStore((s) => s.employee);
  const { open, toggle, close, rootRef, triggerRef } = usePopover();
  const panelId = useId();

  const name = employee?.name ?? '사용자';
  const meta = [employee?.departmentName, employee?.position].filter(Boolean).join(' · ');

  const [ending, setEnding] = useState(false);
  const [failedSession, setFailedSession] = useState(null);
  const sessionId = useAuthStore((s) => s.sessionId);
  const failed = sessionId && failedSession === sessionId;

  const handleLogout = async () => {
    if (ending) return;
    setEnding(true);
    const ended = await logout();
    setEnding(false);
    if (!ended) {
      if (useAuthStore.getState().sessionId === sessionId) setFailedSession(sessionId);
      return;
    }
    if (useAuthStore.getState().sessionId) return;
    close();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const leaveLocally = () => {
    if (useAuthStore.getState().sessionId !== sessionId) return;
    useAuthStore.getState().logout();
    close();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${name} 계정 메뉴`}
        onClick={toggle}
        className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-surface-muted"
      >
        <Avatar>{name[0]}</Avatar>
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
            disabled={ending}
            className="mt-1 flex min-h-10 cursor-pointer items-center gap-2.5 rounded-button-sm px-3 text-danger hover:bg-surface-muted"
          >
            <Icon name="logout" />
            {ending ? '종료 중…' : failed ? '로그아웃 다시 시도' : '로그아웃'}
          </button>
          {failed && (
            <div className="p-2 text-caption">
              <p role="alert">서버에서 체험이 종료됐는지 확인하지 못했어요. 이 탭에서만 나가면 만료 전까지 서버에 체험이 남을 수 있어요.</p>
              <button type="button" className="mt-2 underline" disabled={ending} onClick={leaveLocally}>
                이 탭에서만 나가기
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
