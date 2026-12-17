import { useId } from 'react';
import { Link } from 'react-router-dom';
import { NEW_REQUEST_MENUS } from '../../constants/menus.js';
import { usePopover } from '../../hooks/usePopover.js';
import { cn } from '../../utils/cn.js';
import Button from '../atoms/Button.jsx';
import Icon from '../atoms/Icon.jsx';

/** 헤더의 '새 신청 ▾' 버튼. 휴가·비품 신청 화면으로 바로 이동합니다. */
export default function NewRequestMenu({ className, buttonClassName }) {
  const { open, toggle, close, rootRef, triggerRef } = usePopover();
  const panelId = useId();

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <Button
        ref={triggerRef}
        size="sm"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className={buttonClassName}
      >
        <Icon name="plus" size={16} />
        <span className="max-sm:sr-only">새 신청</span>
        <Icon name="chevronDown" size={16} className="max-sm:hidden" />
      </Button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 top-full z-40 mt-2 flex w-64 flex-col rounded-panel border border-border bg-surface p-1.5 shadow-lg"
        >
          {NEW_REQUEST_MENUS.map((m) => (
            <Link
              key={m.to}
              to={m.to}
              onClick={close}
              className="flex items-center gap-3 rounded-button-sm px-3 py-2.5 text-fg hover:bg-surface-muted hover:text-fg"
            >
              <Icon name={m.icon} className="text-primary" />
              <span className="flex flex-col">
                <span className="font-medium">{m.label}</span>
                <span className="text-caption text-fg-muted">{m.description}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
