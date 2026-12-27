import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import StageFrame from './StageFrame';
import AppMenu from '../ui/AppMenu';
import { ResetViewChip, SnapButton } from '../ui/TopControls';
import EasingTitle from '../ui/EasingTitle';
import TypeSwitch from '../ui/TypeSwitch';
import CopyButton from '../ui/CopyButton';
import MotionTrack from '../ui/MotionTrack';
import PresetStrip from '../ui/PresetStrip';
import DurationControl from '../ui/DurationControl';
import { OpacityPreview, ScalePreview } from '../ui/MotionPreviews';
import ValuesPane from '../ui/ValuesPane';
import { MotionIcon, PresetsIcon, ValuesIcon } from '../ui/icons';
import { useMediaQuery } from '../../hooks';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import { COMPACT_SIDE_DOCK_QUERY } from '../../constants';
import { storage } from '../../utils/storage';
import { haptic } from '../../utils/haptics';

// ─────────────────────────────────────────────
//  CompactLayout – phones, small tablets and short windows.
//
//  The canvas gets every pixel the controls don't need. What you always want
//  while editing (what it is, how it moves, copy) never hides; the rest is
//  one tab away, in the thumb zone:
//
//    ┌──────────────────────────┐
//    │ ◠⌄ Curve Spring Bounce ⊞ │  app menu · type · snap to grid
//    │                          │
//    │          canvas          │  stage (the curve is fitted here)
//    │                          │
//    ├───────────  ─  ──────────┤  grabber (tap / swipe)
//    │ Ease-In-Out       [Copy] │  what you're editing
//    │ ──┼────────●─────────┼── │  live motion
//    │ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢    │  pane (folds away)
//    │ Presets  Motion   Values │  tabs
//    └──────────────────────────┘
//
//  In landscape the dock becomes a column beside the canvas (_compact.css).
// ─────────────────────────────────────────────

type DockTab = 'presets' | 'motion' | 'values';

const TAB_KEY = 'bezierMotion.dockTab';
const COLLAPSED_KEY = 'bezierMotion.dockCollapsed';
const SWIPE_START = 8;      // px of vertical travel before a press becomes a swipe
const SWIPE_COMMIT = 28;    // px of travel that opens / closes the dock…
const SWIPE_VELOCITY = 0.2; // …or px/ms, so a short quick flick is enough

const TABS: { id: DockTab; label: string; icon: React.ReactNode }[] = [
  { id: 'presets', label: 'Presets', icon: <PresetsIcon size={22} /> },
  { id: 'motion', label: 'Motion', icon: <MotionIcon size={22} /> },
  { id: 'values', label: 'Values', icon: <ValuesIcon size={22} /> },
];

const readTab = (): DockTab => {
  const stored = storage.get(TAB_KEY);
  return TABS.find((t) => t.id === stored)?.id ?? 'presets';
};

interface Swipe {
  id: number;
  x0: number;
  y0: number;
  t0: number;
  startH: number;
  fullH: number;
  active: boolean;
}

const CompactLayout: React.FC = () => {
  const sideDock = useMediaQuery(COMPACT_SIDE_DOCK_QUERY);

  const [tab, setTab] = useState<DockTab>(readTab);
  const [collapsed, setCollapsed] = useState<boolean>(() => storage.get(COLLAPSED_KEY) === '1');
  useEffect(() => { storage.set(TAB_KEY, tab); }, [tab]);
  useEffect(() => { storage.set(COLLAPSED_KEY, collapsed ? '1' : '0'); }, [collapsed]);

  const isCollapsed = collapsed && !sideDock; // the side column never collapses

  const dockRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<Swipe | null>(null);
  const swallowClick = useRef(false);
  useKeyboardInset(dockRef);

  const openTab = (id: DockTab) => {
    if (swallowClick.current) return;
    setTab(id);
    setCollapsed(false);
    haptic(4);
  };

  // Tapping the tab you're on folds the dock away, like the grabber does
  const onTabClick = (id: DockTab) => {
    if (id === tab && !sideDock) toggleCollapsed();
    else openTab(id);
  };

  const toggleCollapsed = () => {
    if (swallowClick.current) return;
    setCollapsed(!isCollapsed);
    haptic(6);
  };

  // ── Swipe the dock header up / down to open / close the dock ────
  // The press only becomes a swipe after SWIPE_START px of mostly-vertical
  // travel, so taps on the buttons inside the header still work.
  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipe.current) return; // ignore extra fingers
    swallowClick.current = false;
    if (sideDock || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const inner = bodyRef.current?.firstElementChild as HTMLElement | null;
    const fullH = inner?.offsetHeight ?? 0;
    swipe.current = {
      id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp,
      startH: isCollapsed ? 0 : fullH, fullH, active: false,
    };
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
    // The body follows the finger; past fully open it resists (rubber band).
    let h = s.startH - dy;
    if (h > s.fullH) h = s.fullH + (h - s.fullH) * 0.2;
    if (bodyRef.current) bodyRef.current.style.height = `${Math.max(0, h)}px`;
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
    const flick = Math.abs(dy) / Math.max(1, e.timeStamp - s.t0) > SWIPE_VELOCITY;
    const commit = Math.abs(dy) > SWIPE_COMMIT || flick;
    const next = commit && dy !== 0 ? dy > 0 : isCollapsed;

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
    <div className="compact">
      <header className="compact-topbar">
        <AppMenu />
        {!sideDock && <TypeSwitch />}
        <SnapButton />
        <ResetViewChip />
      </header>

      {/* The curve is fitted inside this box */}
      <StageFrame className="compact-stage" />

      <section ref={dockRef} className={`dock${isCollapsed ? ' dock--collapsed' : ''}`} aria-label="Editor">
        <div
          className="dock__header"
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerEnd}
          onPointerCancel={onHeaderPointerEnd}
        >
          {!sideDock && (
            <button
              type="button"
              className="dock__grabber"
              onClick={toggleCollapsed}
              aria-expanded={!isCollapsed}
              aria-controls="dock-pane"
              aria-label={isCollapsed ? 'Show editor panel' : 'Hide editor panel'}
            />
          )}
          {sideDock && <TypeSwitch />}
          <div className="dock__current">
            <EasingTitle showValues onOpen={() => openTab('values')} />
            <CopyButton />
          </div>
          <MotionTrack />
        </div>

        <div className="dock__body" ref={bodyRef}>
          <div className="dock__pane" id="dock-pane" inert={isCollapsed}>
            {tab === 'presets' && <PresetStrip />}
            {tab === 'motion' && (
              <div className="motion-pane">
                <DurationControl />
                <ScalePreview />
                <OpacityPreview />
              </div>
            )}
            {tab === 'values' && <ValuesPane />}
          </div>
        </div>

        <div className="dock__tabs" role="group" aria-label="Editor panels">
          {TABS.map(({ id, label, icon }) => {
            const open = tab === id && !isCollapsed;
            return (
              <button
                key={id}
                type="button"
                data-dock-tab={id}
                className={`dock__tab${open ? ' is-active' : ''}`}
                aria-pressed={open}
                aria-controls="dock-pane"
                onClick={() => onTabClick(id)}
              >
                {icon}
                {label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default CompactLayout;
