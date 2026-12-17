import { NavLink } from 'react-router-dom';
import Icon from '../atoms/Icon.jsx';
import { cn } from '../../utils/cn.js';

const ROW = 'flex min-h-11 items-center gap-3 rounded-control px-3 text-body text-fg';

const VARIANTS = {
  // 아이콘 + 이름 한 줄 (모바일 서랍 메뉴)
  row: (active) => cn(ROW, 'hover:bg-surface-muted', active && 'bg-primary-soft font-semibold text-primary-strong hover:bg-primary-soft'),
  // 아이콘만 있는 동그란 버튼, 마우스를 올리거나 키보드로 고르면 오른쪽에 이름 말풍선 (PillNav)
  icon: (active) =>
    cn(
      'group relative grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-muted hover:text-fg',
      active && 'bg-primary-soft text-primary-strong hover:bg-primary-soft hover:text-primary-strong',
    ),
};

/**
 * 사이드바 메뉴 한 줄. 현재 페이지면 aria-current="page"가 자동으로 붙습니다.
 *
 * @param {'row' | 'icon'} [props.variant='row'] row: 아이콘+이름 한 줄 · icon: 동그란 아이콘 버튼(이름은 말풍선)
 */
export default function NavItem({ to, icon, end, onClick, variant = 'row', children }) {
  const isIcon = variant === 'icon';
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      aria-label={isIcon ? children : undefined}
      className={({ isActive }) => VARIANTS[variant](isActive)}
    >
      {icon && <Icon name={icon} size={isIcon ? 20 : 18} />}
      {isIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-full z-10 ml-3 whitespace-nowrap rounded-button-sm bg-fg px-2.5 py-1.5 text-label text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {children}
        </span>
      ) : (
        children
      )}
    </NavLink>
  );
}
