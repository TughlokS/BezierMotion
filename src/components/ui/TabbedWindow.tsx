import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useScrollTabs } from '../../hooks/useScrollTabs';
import { useSectionPeek } from '../../hooks/useSectionPeek';
import { useSectionSnap } from '../../hooks/useSectionSnap';
import { ChevronDownIcon } from './icons';
import './TabbedWindow.css';

// ─────────────────────────────────────────────
//  TabbedWindow – the shell shared by Settings, How it works and the Library.
//  Every page sits in one scroll area, so moving between them is plain native
//  scrolling; the selected tab follows it (see useScrollTabs), and it never
//  comes to rest between two pages (see useSectionSnap).
// ─────────────────────────────────────────────

export interface WindowTab<Id extends string = string> {
  id: Id;
  label: string;
  icon: React.ReactNode;
  component: React.ComponentType;
}

interface Props<Id extends string> {
  title: string;
  tabs: readonly WindowTab<Id>[];
  initialTab?: Id;
  /** For adjustments to a single window */
  className?: string;
  /** Told which tab is selected, e.g. to open there next time */
  onTabChange?: (id: Id) => void;
  onClose: () => void;
}

/** Memoised: selecting a tab while scrolling never re-renders the pages. */
const Pages = React.memo(function Pages({ tabs, onPick }: { tabs: readonly WindowTab[]; onPick: (id: string) => void }) {
  return tabs.map(({ id, label, icon, component: Content }, i) => {
    const next = tabs[i + 1];
    return (
      <section key={id} className="window__page" data-tab={id} aria-label={label}>
        <div className="window__page-body">
          <h1 className="window__title">
            <span className="window__title-icon" aria-hidden="true">{icon}</span>
            {label}
          </h1>
          <Content />
          {next && (
            <button type="button" className="window__next" onClick={() => onPick(next.id)}>
              <span>Next: <strong>{next.label}</strong></span>
              <ChevronDownIcon size={16} />
            </button>
          )}
        </div>
      </section>
    );
  });
});

interface Pill { x: number; y: number; w: number; h: number }

/** Mount it to open it, unmount it to close it. */
function TabbedWindow<Id extends string>({ title, tabs, initialTab, className = '', onTabChange, onClose }: Props<Id>) {
  const headingId = useId();
  const [activeTab, setActiveTab] = useState<Id>(initialTab ?? tabs[0].id);
  const [pill, setPill] = useState<Pill | null>(null);
  const [pillReady, setPillReady] = useState(false); // no slide on the first placement
  const navRef = useRef<HTMLElement>(null);
  const pressStartedOnBackdrop = useRef(false);
  const windowRef = useFocusTrap(true);

  const selectTab = (id: Id) => {
    setActiveTab(id);
    onTabChange?.(id);
  };
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pickTab = useScrollTabs(scrollerRef, activeTab, selectTab);
  useSectionSnap(scrollerRef);
  useSectionPeek(scrollerRef);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Slide the highlight to the selected tab, and keep that tab in the middle
  // of the tab row on phones. Offsets, not client rects: the row scrolls.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current]');
    if (!nav || !tab) return;
    const place = () => setPill({ x: tab.offsetLeft, y: tab.offsetTop, w: tab.offsetWidth, h: tab.offsetHeight });
    place();
    nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
    const raf = requestAnimationFrame(() => setPillReady(true));
    window.addEventListener('resize', place);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
    };
  }, [activeTab]);

  return (
    <div
      className="window-backdrop"
      onPointerDown={(e) => { pressStartedOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && pressStartedOnBackdrop.current) onClose(); }}
    >
      <div className={`window ${className}`} ref={windowRef} role="dialog" aria-modal="true" aria-labelledby={headingId} tabIndex={-1}>
        <aside className="window__sidebar">
          <h2 className="window__heading" id={headingId}>{title}</h2>
          <nav className="window__nav" ref={navRef} aria-label={title}>
            {pill && (
              <div
                className={`window__nav-pill${pillReady ? ' is-ready' : ''}`}
                style={{ width: pill.w, height: pill.h, transform: `translate(${pill.x}px, ${pill.y}px)` }}
              />
            )}
            {tabs.map(({ id, label, icon }) => (
              <button
                key={id}
                type="button"
                className={`window__tab${id === activeTab ? ' is-active' : ''}`}
                aria-current={id === activeTab ? 'page' : undefined}
                onClick={() => pickTab(id)}
              >
                {icon}
                {label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="window__content">
          <div className="window__scroll" ref={scrollerRef}>
            <Pages tabs={tabs} onPick={pickTab as (id: string) => void} />
          </div>
          <button type="button" className="window__done" onClick={onClose}>Done</button>
        </main>
      </div>
    </div>
  );
}

export default TabbedWindow;
