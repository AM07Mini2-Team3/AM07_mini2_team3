import { Link } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore.js';
import { usePendingCounts } from '../../../store/pendingCountStore.js';
import { ADMIN_MENUS, MAIN_MENUS } from '../../../constants/menus.js';
import { ROLE } from '../../../constants/role.js';
import { ROUTES } from '../../../constants/routes.js';
import Logo from '../../atoms/Logo.jsx';
import NavItem from '../../molecules/NavItem.jsx';
import UserMenu from '../../molecules/UserMenu.jsx';

/** 화면 왼쪽 가운데에 떠 있는 세로 알약 메뉴 (768px 이상). 승인 대기 건수는 아이콘 모서리 숫자로 표시 */
export default function PillNav() {
  const isAdmin = useAuthStore((s) => s.employee?.role === ROLE.ADMIN);
  const counts = usePendingCounts();

  return (
    <nav
      aria-label="주 메뉴"
      className="fixed left-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-full border border-border bg-surface p-2.5 shadow-float md:flex"
    >
      <Link to={ROUTES.HOME} className="mb-1 grid size-11 place-items-center rounded-full text-fg hover:text-fg">
        <Logo compact />
      </Link>
      {MAIN_MENUS.map((m) => (
        <NavItem key={m.to} {...m} variant="icon" count={counts[m.to]}>{m.label}</NavItem>
      ))}
      {isAdmin && (
        <>
          <span aria-hidden="true" className="my-1 h-px w-7 bg-divider" />
          {ADMIN_MENUS.map((m) => (
            <NavItem key={m.to} {...m} variant="icon" count={counts[m.to]}>{m.label}</NavItem>
          ))}
        </>
      )}
      <span aria-hidden="true" className="my-1 h-px w-7 bg-divider" />
      <UserMenu compact placement="right" />
    </nav>
  );
}
