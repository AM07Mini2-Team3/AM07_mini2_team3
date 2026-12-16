import { NavLink } from 'react-router-dom';
import Icon from '../atoms/Icon.jsx';
import { cn } from '../../utils/cn.js';

/** 사이드바 메뉴 한 줄. 현재 페이지면 aria-current="page"가 자동으로 붙습니다. */
export default function NavItem({ to, icon, end, onClick, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'flex min-h-11 items-center gap-3 rounded-control px-3 text-body text-fg hover:bg-surface-muted',
          isActive && 'bg-primary-soft font-semibold text-primary-strong hover:bg-primary-soft',
        )
      }
    >
      {icon && <Icon name={icon} />}
      {children}
    </NavLink>
  );
}