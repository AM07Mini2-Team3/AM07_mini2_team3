import { Link, useLocation, useNavigate } from 'react-router-dom';
import { findCurrentMenu } from '../../../constants/menus.js';
import { ROUTES } from '../../../constants/routes.js';
import Button from '../../atoms/Button.jsx';
import Icon from '../../atoms/Icon.jsx';
import NewRequestMenu from '../../molecules/NewRequestMenu.jsx';

/**
 * 화면 위 공통 헤더 (둥근 알약 모양): 현재 위치 + AI에게 묻기 + 새 신청
 * 768px 미만에서는 왼쪽에 서랍 메뉴 열기 버튼이 나옵니다.
 *
 * @param {boolean} props.menuOpen 서랍 메뉴가 열려 있는지
 * @param {() => void} props.onMenuToggle 서랍 메뉴 열기·닫기
 */
export default function AppHeader({ menuOpen, onMenuToggle }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = findCurrentMenu(pathname);
  const isHome = pathname === ROUTES.HOME;

  return (
    <header className="flex h-14 flex-none items-center gap-2 rounded-full border border-border bg-surface px-2 md:h-15 md:pl-6">
      <button
        type="button"
        aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
        aria-expanded={menuOpen}
        onClick={onMenuToggle}
        className="grid size-11 flex-none cursor-pointer place-items-center rounded-full text-fg hover:bg-surface-muted md:hidden"
      >
        <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
      </button>

      <nav aria-label="현재 위치" className="flex min-w-0 items-center gap-2 text-body text-fg-muted">
        {isHome ? (
          <span aria-current="page" className="font-semibold text-fg">홈</span>
        ) : (
          <>
            <Link to={ROUTES.HOME} className="text-fg-muted hover:text-fg max-sm:hidden">홈</Link>
            <Icon name="chevronRight" size={15} className="max-sm:hidden" />
            <span aria-current="page" className="truncate font-semibold text-fg">{current?.label ?? ''}</span>
          </>
        )}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        {pathname !== ROUTES.CHAT && (
          <Button variant="secondary" size="sm" onClick={() => navigate(ROUTES.CHAT)} className="rounded-full max-sm:hidden">
            <Icon name="sparkle" size={16} className="text-primary" />
            AI에게 묻기
          </Button>
        )}
        <NewRequestMenu buttonClassName="rounded-full" />
      </div>
    </header>
  );
}
