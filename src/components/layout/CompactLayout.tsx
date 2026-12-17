import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import StageFrame from './StageFrame';
import ThemeToggle from '../ui/ThemeToggle';
import { ResetViewButton, SnapButton, InfoButton, SettingsButton } from '../ui/TopControls';
import SaveButton from '../ui/SaveButton';
import CurveValuesBar from '../ui/CurveValuesBar';
import DurationPanel from '../ui/DurationPanel';
import TranslatePanel from '../ui/TranslatePanel';
import ScalePanel from '../ui/ScalePanel';
import OpacityPanel from '../ui/OpacityPanel';
import PresetStrip from '../ui/PresetStrip';
import { CurveLogoIcon } from '../ui/Navbar';
import { useMediaQuery } from '../../hooks';
import { APP_NAME, COMPACT_SIDE_DOCK_QUERY } from '../../constants';
import { storage } from '../../utils/storage';
import { haptic } from '../../utils/haptics';

// ─────────────────────────────────────────────
//  CompactLayout – phones, small tablets and short windows.
//
//  Content first (Apple HIG: clarity & deference): the canvas gets every
//  pixel the controls don't need. App-level actions sit in a slim top bar;
//  everything you touch while editing lives in a bottom dock, in the thumb
//  zone:
//
//    ┌──────────────────────────┐
//    │ ◠ CurvedMotion   ⓘ ⚙ ☾  │  top bar
//    │                          │
//    │        canvas            │  stage (curve is fitted here)
//    │                   ⌖  ▦   │  view tools
//    ├──────────────────────────┤
//    │         ───              │  grabber (tap / swipe)
//    │ [Presets|Motion]   💾  ⌄ │
//    │  chips… / previews…      │  body (collapsible)
//    │ 0.42  0  0.58  1      ⧉  │  values + copy (always visible)
//    └──────────────────────────┘
//
//  In landscape on short screens the dock becomes a column beside the
//  canvas (top bar on top of it) – see _compact.css.
// ─────────────────────────────────────────────

type DockTab = 'presets' | 'motion';

const TAB_KEY = 'bezierMotion.dockTab';
const COLLAPSED_KEY = 'bezierMotion.dockCollapsed';
const SWIPE_START = 8;   // px of vertical travel before a press becomes a swipe
const SWIPE_COMMIT = 28; // px of travel that opens / closes the dock

const TABS: { id: DockTab; label: string }[] = [
  { id: 'presets', label: 'Presets' },
  { id: 'motion', label: 'Motion' },
];

const ChevronIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

interface Swipe {
  id: number;
  x0: number;
  y0: number;
  startH: number;
  fullH: number;
  active: boolean;
}

const CompactLayout: React.FC = () => {
  const sideDock = useMediaQuery(COMPACT_SIDE_DOCK_QUERY);

  const [tab, setTab] = useState<DockTab>(() => (storage.get(TAB_KEY) === 'motion' ? 'motion' : 'presets'));
  // First visit on a short screen: start collapsed so the curve gets the room.
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const stored = storage.get(COLLAPSED_KEY);
    return stored === null ? window.innerHeight < 640 : stored === '1';
  });
  useEffect(() => { storage.set(TAB_KEY, tab); }, [tab]);
  useEffect(() => { storage.set(COLLAPSED_KEY, collapsed ? '1' : '0'); }, [collapsed]);

  const isCollapsed = collapsed && !sideDock; // the side column never collapses

  const dockRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<Swipe | null>(null);
  const swallowClick = useRef(false);

  const selectTab = (id: DockTab) => {
    if (swallowClick.current) return;
    if (isCollapsed) setCollapsed(false);
    if (id !== tab) {
      setTab(id);
      haptic(4);
    }
  };

  const toggleCollapsed = () => {
    if (swallowClick.current) return;
    setCollapsed(!isCollapsed);
    haptic(6);
  };

  // ── Swipe the dock header up / down to open / close the dock ────
  // The press only becomes a swipe after SWIPE_START px of mostly-vertical
  // travel, so taps on the tabs and buttons inside the header still work.
  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (sideDock || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const inner = bodyRef.current?.firstElementChild as HTMLElement | null;
    const fullH = inner?.offsetHeight ?? 0;
    swipe.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, startH: isCollapsed ? 0 : fullH, fullH, active: false };
  };

  const onHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId) return;
    const dy = e.clientY - s.y0;
    if (!s.active) {
      if (Math.abs(dy) < SWIPE_START || Math.abs(dy) < Math.abs(e.clientX - s.x0)) return;
      s.active = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      dockRef.current?.classList.add('dock--dragging');
    }
    // Body follows the finger; past either end it resists (rubber band).
    let h = s.startH - dy;
    if (h > s.fullH) h = s.fullH + (h - s.fullH) * 0.25;
    if (h < 0) h = 0;
    if (bodyRef.current) bodyRef.current.style.height = `${h}px`;
  };

  const onHeaderPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId) return;
    swipe.current = null;
    if (!s.active) return;
    // The click that may trail a swipe must not toggle again (cleared right after)
    swallowClick.current = true;
    window.setTimeout(() => { swallowClick.current = false; }, 80);

    const dy = e.type === 'pointercancel' ? 0 : e.clientY - s.y0;
    let next = isCollapsed;
    if (!isCollapsed && dy > SWIPE_COMMIT) next = true;
    else if (isCollapsed && dy < -SWIPE_COMMIT) next = false;

    // Commit the new state first, then release the inline height in the same
    // frame, so the CSS transition runs from where the finger left the body.
    if (next !== isCollapsed) {
      flushSync(() => setCollapsed(next));
      haptic(6);
    }
    dockRef.current?.classList.remove('dock--dragging');
    if (bodyRef.current) bodyRef.current.style.height = '';
  };

  return (
    <div className={`compact${sideDock ? ' compact--side' : ''}`}>
      {/* ── Top bar: identity + app-level actions ── */}
      <header className="compact-topbar">
        <div className="compact-topbar__brand">
          <span className="compact-topbar__logo"><CurveLogoIcon /></span>
          <span className="compact-topbar__name">{APP_NAME}</span>
        </div>
        <div className="compact-topbar__actions">
          <InfoButton base="chrome-btn" />
          <SettingsButton base="chrome-btn" />
          <ThemeToggle className="theme-toggle--inline" />
        </div>
      </header>

      {/* ── Stage: the curve is fitted inside this box ── */}
      <StageFrame className="compact-stage">
        <div className="compact-stage__tools" role="toolbar" aria-label="View controls">
          <ResetViewButton base="chrome-btn" />
          <SnapButton base="chrome-btn" />
        </div>
      </StageFrame>

      {/* ── Dock ── */}
      <section
        ref={dockRef}
        className={`dock${isCollapsed ? ' dock--collapsed' : ''}`}
        aria-label="Editor"
      >
        <div
          className="dock__header"
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerEnd}
          onPointerCancel={onHeaderPointerEnd}
        >
          <button
            type="button"
            className="dock__grabber"
            onClick={toggleCollapsed}
            tabIndex={-1}
            aria-hidden="true"
          />
          <div className="dock__bar">
            <div className="dock-tabs" role="tablist" aria-label="Editor panels">
              {TABS.map(({ id, label }) => {
                const selected = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`dock-tab-${id}`}
                    data-dock-tab={id}
                    aria-selected={selected}
                    aria-controls="dock-panel"
                    tabIndex={selected ? 0 : -1}
                    className={`dock-tabs__tab${selected ? ' is-active' : ''}`}
                    onClick={() => selectTab(id)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                        e.preventDefault();
                        const next = TABS[(TABS.findIndex(t => t.id === id) + 1) % TABS.length].id;
                        selectTab(next);
                        document.getElementById(`dock-tab-${next}`)?.focus();
                      }
                    }}
                  >
                    {label}
                  </button>
                );
              })}
              <span className={`dock-tabs__thumb dock-tabs__thumb--${tab}`} aria-hidden="true" />
            </div>

            <div className="dock__actions">
              <SaveButton className="dock__save" />
              {!sideDock && (
                <button
                  type="button"
                  className="chrome-btn dock__toggle"
                  onClick={toggleCollapsed}
                  aria-expanded={!isCollapsed}
                  aria-controls="dock-panel"
                  aria-label={isCollapsed ? 'Show editor panel' : 'Hide editor panel'}
                  title={isCollapsed ? 'Show panel' : 'Hide panel'}
                >
                  <ChevronIcon />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="dock__body" ref={bodyRef}>
          <div
            className="dock__panel"
            id="dock-panel"
            role="tabpanel"
            aria-labelledby={`dock-tab-${tab}`}
            inert={isCollapsed}
          >
            {tab === 'presets' ? (
              <PresetStrip />
            ) : (
              <div className="motion-pane">
                <DurationPanel />
                <div className="motion-pane__previews">
                  <TranslatePanel />
                  <ScalePanel />
                  <OpacityPanel />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="dock__values">
          <CurveValuesBar />
        </div>
      </section>
    </div>
  );
};

export default CompactLayout;
