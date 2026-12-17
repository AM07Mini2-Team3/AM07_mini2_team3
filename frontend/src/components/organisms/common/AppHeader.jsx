import { Link, useLocation, useNavigate } from 'react-router-dom';
import { findCurrentMenu } from '../../../constants/menus.js';
import { ROUTES } from '../../../constants/routes.js';
import Button from '../../atoms/Button.jsx';
import Icon from '../../atoms/Icon.jsx';
import NewRequestMenu from '../../molecules/NewRequestMenu.jsx';
import UserMenu from '../../molecules/UserMenu.jsx';

/**
 * 화면 위 공통 헤더 (둥근 알약 모양): 현재 위치 + AI에게 묻기 + 새 신청
 * 768px 미만에서는 오른쪽 끝에 계정 메뉴가 나옵니다. (768px 이상은 PillNav 아래쪽에 있음)
 */
export default function AppHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = findCurrentMenu(pathname);
  const isHome = pathname === ROUTES.HOME;

  return (
    <header className="flex h-14 flex-none items-center gap-2 rounded-full border border-border bg-surface pl-5 pr-2 md:h-15 md:pl-6">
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
        <UserMenu compact placement="bottom" className="md:hidden" />
      </div>
    </header>
  );
}
