import React, { useEffect, useRef, useState } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { APP_NAME } from '../../constants';
import { ChevronDownIcon, CurveLogoIcon, HelpIcon, MoonIcon, SlidersIcon, SunIcon } from './icons';

// ─────────────────────────────────────────────
//  AppMenu – compact layout: the logo opens the app-level actions (theme,
//  help, settings). They're rarely needed while editing, so they get labels
//  in a menu instead of three permanent icons over the canvas.
// ─────────────────────────────────────────────

const AppMenu: React.FC = () => {
  const { isDarkResolved, setThemeMode, setInfoModalOpen, setSettingsModalOpen } = usePlayground();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('button')?.focus({ preventScroll: true });

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const items = [...(listRef.current?.querySelectorAll('button') ?? [])];
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    };
    // Capture: the canvas handles pointerdown itself
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const run = (action: () => void) => {
    setOpen(false);
    triggerRef.current?.focus(); // dialogs return focus here when they close
    action();
  };

  return (
    <div className="app-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="app-menu__trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${APP_NAME} menu`}
      >
        <span className="app-menu__logo"><CurveLogoIcon size={22} /></span>
        <ChevronDownIcon size={14} />
      </button>

      <div className={`app-menu__list${open ? ' is-open' : ''}`} ref={listRef} role="menu" aria-label={APP_NAME} inert={!open}>
        <button
          type="button" role="menuitem" className="app-menu__item"
          onClick={() => run(() => setThemeMode(isDarkResolved ? 'light' : 'dark', triggerRef.current))}
        >
          {isDarkResolved ? <SunIcon /> : <MoonIcon />}
          {isDarkResolved ? 'Light mode' : 'Dark mode'}
        </button>
        <button type="button" role="menuitem" className="app-menu__item" onClick={() => run(() => setInfoModalOpen(true))}>
          <HelpIcon />
          How it works
        </button>
        <button type="button" role="menuitem" className="app-menu__item" onClick={() => run(() => setSettingsModalOpen(true))}>
          <SlidersIcon />
          Settings
        </button>
      </div>
    </div>
  );
};

export default AppMenu;
