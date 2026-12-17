import { useId } from 'react';
import { useAuthStore } from '../../../store/authStore.js';
import { usePendingCounts } from '../../../store/pendingCountStore.js';
import { ADMIN_MENUS, MAIN_MENUS } from '../../../constants/menus.js';
import { ROLE } from '../../../constants/role.js';
import { usePopover } from '../../../hooks/usePopover.js';
import { cn } from '../../../utils/cn.js';
import Icon from '../../atoms/Icon.jsx';
import NavItem from '../../molecules/NavItem.jsx';

/**
 * 768px 미만: 오른쪽 아래 동그란 버튼을 누르면 메뉴 아이콘이 위로 펼쳐짐 (768px 이상은 PillNav)
 * 버튼에 가까운 쪽부터 홈 → AI 도우미 → … 순서이고, 키보드 Tab 순서도 같습니다.
 * 바깥을 누르거나 Esc를 누르면 닫히고, 닫혀 있을 때는 inert로 메뉴에 포커스가 가지 않습니다.
 *
 * @param {string} [props.className] 위치 조정 (예: 입력창이 있는 화면에서 위로 올림)
 */
export default function FabNav({ className }) {
  const isAdmin = useAuthStore((s) => s.employee?.role === ROLE.ADMIN);
  const counts = usePendingCounts();
  const { open, toggle, close, rootRef, triggerRef } = usePopover();
  const navId = useId();
  // 닫혀 있어도 승인 대기 건이 있다는 걸 알 수 있게 버튼 모서리에 점 표시
  const hasPending = Object.values(counts).some((c) => c > 0);

  return (
    <>
      {open && <div aria-hidden="true" className="fixed inset-0 z-30 bg-fg/40 md:hidden" />}

      {/* 틀 자체는 터치를 받지 않음: 닫힌 메뉴 자리 뒤의 화면도 누를 수 있게 (버튼·열린 메뉴만 pointer-events-auto) */}
      <div ref={rootRef} className={cn('pointer-events-none fixed bottom-4 right-4 z-40 flex flex-col-reverse items-center gap-3 md:hidden', className)}>
        <button
          ref={triggerRef}
          type="button"
          aria-label={open ? '메뉴 닫기' : hasPending ? '메뉴 열기, 승인 대기 있음' : '메뉴 열기'}
          aria-expanded={open}
          aria-controls={navId}
          onClick={toggle}
          className="pointer-events-auto relative grid size-14 cursor-pointer place-items-center rounded-full bg-primary text-white shadow-fab hover:bg-primary-strong"
        >
          {/* 헤더 '새 신청'(+)과 헷갈리지 않게 메뉴 모양 아이콘 */}
          <Icon name={open ? 'close' : 'menu'} size={24} />
          {!open && hasPending && (
            <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-surface bg-pending" />
          )}
        </button>

        <nav
          id={navId}
          aria-label="주 메뉴"
          inert={!open}
          className={cn(
            'flex flex-col-reverse items-center gap-3 transition motion-reduce:transition-none',
            // 낮은 화면: 메뉴가 화면 위로 넘치지 않게 높이를 제한하고 메뉴 안에서 스크롤 (버튼 쪽 '홈'부터 보임)
            'short:max-h-[calc(100dvh-6rem)] short:overflow-y-auto short:p-1 short:[scrollbar-width:none]',
            open ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
          )}
        >
          {MAIN_MENUS.map((m) => (
            <NavItem key={m.to} {...m} variant="float" count={counts[m.to]} onClick={close}>{m.label}</NavItem>
          ))}
          {isAdmin &&
            ADMIN_MENUS.map((m) => (
              <NavItem key={m.to} {...m} variant="float" count={counts[m.to]} onClick={close}>{m.label}</NavItem>
            ))}
        </nav>
      </div>
    </>
  );
}
