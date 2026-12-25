import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

// ─────────────────────────────────────────────
//  useScrollPastEdge – calls onPast(1) when the user keeps scrolling beyond
//  the bottom of a scroll area, and onPast(-1) beyond the top.
//
//  Only a gesture that begins at the edge counts. Arriving there with
//  leftover momentum never triggers it, and one gesture triggers at most once.
//  onPast returns whether it did something.
// ─────────────────────────────────────────────

const GESTURE_GAP_MS = 160; // a pause this long ends a wheel gesture
const WHEEL_DISTANCE = 60;  // less than one mouse wheel notch
const TOUCH_DISTANCE = 64;

type Direction = 1 | -1;

const atEdge = (el: Element, dir: Direction) =>
  dir === 1 ? el.scrollTop + el.clientHeight >= el.scrollHeight - 1 : el.scrollTop <= 0;

function useScrollPastEdge(
  rootRef: RefObject<HTMLElement | null>,
  scrollerSelector: string,
  enabled: boolean,
  onPast: (dir: Direction) => boolean,
) {
  const onPastRef = useRef(onPast);
  useEffect(() => {
    onPastRef.current = onPast;
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return;

    const scroller = () => root.querySelector(scrollerSelector);
    // An open dropdown must not be scrolled away
    const isBusy = () => root.querySelector('[aria-expanded="true"]') !== null;

    let lastWheel = -Infinity;
    let wheelDir: Direction = 1;
    let armed = false; // the gesture began at the edge
    let fired = false; // the gesture already did its job
    let distance = 0;

    const onWheel = (e: WheelEvent) => {
      const el = scroller();
      if (!el || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const dir: Direction = e.deltaY > 0 ? 1 : -1;
      const isNew = e.timeStamp - lastWheel > GESTURE_GAP_MS;
      lastWheel = e.timeStamp;

      if (isNew) fired = false;
      if (fired) {
        e.preventDefault(); // leftover momentum must not scroll the new panel
        return;
      }
      if (isNew || dir !== wheelDir) {
        wheelDir = dir;
        distance = 0;
        armed = atEdge(el, dir) && !isBusy();
      }
      if (!armed) return;

      distance += Math.abs(e.deltaY) * (e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : 32);
      if (distance >= WHEEL_DISTANCE) {
        armed = false;
        fired = onPastRef.current(dir);
      }
    };

    let touch: { x: number; y: number; top: boolean; bottom: boolean } | null = null;

    const onTouchStart = (e: TouchEvent) => {
      const el = scroller();
      const target = e.target as Element;
      touch = null;
      if (!el || e.touches.length !== 1 || !el.contains(target) || isBusy()) return;
      if (target.closest('input, textarea, [role="slider"]')) return;
      const { clientX, clientY } = e.touches[0];
      touch = { x: clientX, y: clientY, top: atEdge(el, -1), bottom: atEdge(el, 1) };
    };

    const onTouchEnd = (e: TouchEvent) => {
      const start = touch;
      touch = null;
      if (!start || e.touches.length > 0) return;
      const { clientX, clientY } = e.changedTouches[0];
      const pulled = start.y - clientY; // finger moving up scrolls down
      if (Math.abs(pulled) < TOUCH_DISTANCE || Math.abs(pulled) < 1.5 * Math.abs(start.x - clientX)) return;
      if (pulled > 0 ? start.bottom : start.top) onPastRef.current(pulled > 0 ? 1 : -1);
    };

    const onTouchCancel = () => {
      touch = null;
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchend', onTouchEnd, { passive: true });
    root.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchend', onTouchEnd);
      root.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [rootRef, scrollerSelector, enabled]);
}

// ─────────────────────────────────────────────
//  useScrollBetweenTabs – for the tabbed windows (settings, info): scrolling
//  past the end of a tab opens the next one; past its top, the previous one,
//  which then shows its end so the scroll feels continuous.
//  Returns the ref for the element that holds the active tab's content.
// ─────────────────────────────────────────────

const TAB_BODY = '.theme-settings-panel__body';

export function useScrollBetweenTabs<Id extends string>(
  tabs: readonly { id: Id }[],
  activeTab: Id,
  onTabChange: (id: Id) => void,
  isOpen: boolean,
) {
  const contentRef = useRef<HTMLElement>(null);
  const openAtEndRef = useRef(false);

  useScrollPastEdge(contentRef, TAB_BODY, isOpen, (dir) => {
    const next = tabs[tabs.findIndex((t) => t.id === activeTab) + dir];
    if (!next) return false;
    openAtEndRef.current = dir === -1;
    onTabChange(next.id);
    return true;
  });

  useLayoutEffect(() => {
    const body = contentRef.current?.querySelector(TAB_BODY);
    if (body && openAtEndRef.current) body.scrollTop = body.scrollHeight;
    openAtEndRef.current = false;
  }, [activeTab]);

  return contentRef;
}
