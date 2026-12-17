import { useAuthStore } from '../../../store/authStore.js';
import { usePendingCounts } from '../../../store/pendingCountStore.js';
import { ADMIN_MENUS, MAIN_MENUS } from '../../../constants/menus.js';
import { ROLE } from '../../../constants/role.js';
import { cn } from '../../../utils/cn.js';
import Logo from '../../atoms/Logo.jsx';
import NavItem from '../../molecules/NavItem.jsx';
import UserMenu from '../../molecules/UserMenu.jsx';

/**
 * 768px 미만에서 왼쪽에서 열리는 서랍 메뉴 (768px 이상은 PillNav가 대신함)
 * 닫혀 있을 때는 inert로 키보드 포커스가 화면 밖 메뉴로 가지 않게 합니다.
 *
 * @param {boolean} props.open 열림 여부
 * @param {() => void} [props.onNavigate] 메뉴를 눌렀을 때 (서랍 닫기)
 */
export default function Sidebar({ open, onNavigate }) {
  const isAdmin = useAuthStore((s) => s.employee?.role === ROLE.ADMIN);
  const counts = usePendingCounts();

  return (
    <aside
      inert={!open}
      className={cn(
        'fixed inset-y-0 left-0 z-30 flex w-[min(280px,85vw)] flex-col gap-0.5 overflow-y-auto bg-surface p-4 md:hidden',
        'transition-transform motion-reduce:transition-none',
        open ? 'translate-x-0' : '-translate-x-[105%]',
      )}
    >
      <Logo className="px-2 pb-4 pt-1" />

      <nav aria-label="주 메뉴" className="flex flex-col gap-0.5">
        {MAIN_MENUS.map((m) => (
          <NavItem key={m.to} {...m} count={counts[m.to]} onClick={onNavigate}>{m.label}</NavItem>
        ))}
      </nav>

      {isAdmin && (
        <div className="mt-3 flex flex-col gap-0.5 border-t border-border pt-3">
          <span className="px-3 pb-1.5 text-caption font-semibold text-fg-muted">관리자</span>
          {ADMIN_MENUS.map((m) => (
            <NavItem key={m.to} {...m} count={counts[m.to]} onClick={onNavigate}>{m.label}</NavItem>
          ))}
        </div>
      )}

      <UserMenu className="mt-auto pt-4" />
    </aside>
  );
}
