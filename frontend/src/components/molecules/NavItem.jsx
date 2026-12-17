import { NavLink } from 'react-router-dom';
import Icon from '../atoms/Icon.jsx';
import { cn } from '../../utils/cn.js';

// flex-none: 낮은 화면에서 메뉴가 스크롤될 때 버튼이 눌려 작아지지 않게
const ROUND = 'relative grid size-11 flex-none place-items-center rounded-full';

const VARIANTS = {
  // 알약 메뉴 안의 아이콘. 마우스를 올리거나 키보드로 고르면 오른쪽에 이름 말풍선 (PillNav)
  icon: (active) =>
    cn(
      ROUND,
      'group text-fg-muted hover:bg-surface-muted hover:text-fg',
      active && 'bg-primary-soft text-primary-strong hover:bg-primary-soft hover:text-primary-strong',
    ),
  // 화면 위에 떠 있는 흰 동그라미. 이름은 화면에 쓰지 않고 aria-label로만 알림 (FabNav)
  float: (active) =>
    cn(
      ROUND,
      'bg-surface text-fg shadow-float hover:bg-surface-muted hover:text-fg',
      active && 'bg-primary-soft text-primary-strong hover:bg-primary-soft hover:text-primary-strong',
    ),
};

/**
 * 메뉴 1개 (동그란 아이콘 버튼). 현재 페이지면 aria-current="page"가 자동으로 붙습니다.
 * 화면에 이름이 없으므로 aria-label로 메뉴 이름과 승인 대기 건수를 읽어 줍니다.
 *
 * @param {'icon' | 'float'} [props.variant='icon'] icon: 알약 메뉴용(이름 말풍선) · float: 떠 있는 버튼용
 * @param {number | null} [props.count] 승인 대기 건수 (1 이상일 때만 표시, 10 이상은 9+)
 */
export default function NavItem({ to, icon, end, onClick, variant = 'icon', count, children }) {
  const hasCount = count > 0;

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      aria-label={hasCount ? `${children}, 승인 대기 ${count}건` : children}
      className={({ isActive }) => VARIANTS[variant](isActive)}
    >
      {icon && <Icon name={icon} size={20} />}
      {hasCount && (
        <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full border-2 border-surface bg-pending px-1 text-caption font-bold leading-none text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
      {variant === 'icon' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-full z-10 ml-3 whitespace-nowrap rounded-button-sm bg-fg px-2.5 py-1.5 text-label text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {children}
          {hasCount && ` · 대기 ${count}`}
        </span>
      )}
    </NavLink>
  );
}
