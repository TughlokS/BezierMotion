import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { ZOOM_MAX, ZOOM_MIN, ZOOM_SENSITIVITY } from '../constants';
import { useEasing, usePlayground, useView } from '../context/PlaygroundContext';
import { clamp } from '../utils';
import { haptic } from '../utils/haptics';
import { computeView, panLimits } from '../utils/viewTransform';

// ─────────────────────────────────────────────
//  useCanvasGestures – everything you can do to the canvas.
//
//  Pointer Events, so mouse, touch and pen share one code path:
//    • drag a handle            → edit the easing (44px touch targets)
//    • drag empty space         → pan   (mouse: left or right button)
//    • two-finger pinch         → zoom + pan, anchored under the fingers
//    • wheel / trackpad pinch   → zoom, anchored at the cursor height
//    • focus a handle + arrows  → nudge it (Shift = 10×), for keyboards
//
//  Pointer updates are coalesced to one state update per animation frame.
// ─────────────────────────────────────────────

type Gesture =
  | { kind: 'none' }
  | { kind: 'handle'; id: number; pointerId: number; offX: number; offY: number }
  | { kind: 'pan'; pointerId: number; lastX: number; lastY: number; speedY: number }
  | { kind: 'pinch'; a: number; b: number; lastDist: number; lastMidX: number; lastMidY: number };

const NUDGES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
};

export function useCanvasGestures(svgRef: RefObject<SVGSVGElement | null>) {
  const { easing, values, handles, setValues, keepHandlesInReach, setActiveHandle } = useEasing();
  const { panOffsetPx, panOffsetXPx, zoom, frame, moveView, holdView } = useView();
  const { snapToGrid, snapStep } = usePlayground();
  const grid = easing.snaps && snapToGrid ? snapStep : null;

  const gesture = useRef<Gesture>({ kind: 'none' });
  const pointers = useRef(new Map<number, { x: number; y: number; type: string }>());
  /** The handle dragged last. It is drawn on top. */
  const [topHandle, setTopHandle] = useState(1);
  const [isTouch, setIsTouch] = useState(false);

  // Latest values for the event handlers. Handlers write here first and the
  // React state catches up once per frame (see flush).
  const live = useRef({ easing, values, panX: panOffsetXPx, panY: panOffsetPx, zoom, frame, grid });
  const pending = useRef({ values: false, view: false });
  const flushRaf = useRef(0);

  useLayoutEffect(() => {
    const L = live.current;
    L.easing = easing;
    L.frame = frame;
    L.grid = grid;
    // Don't clobber in-flight handler values with stale state.
    if (gesture.current.kind === 'none' && !flushRaf.current) {
      L.values = values;
      L.panX = panOffsetXPx;
      L.panY = panOffsetPx;
      L.zoom = zoom;
    }
  });

  const flush = useCallback(() => {
    cancelAnimationFrame(flushRaf.current);
    flushRaf.current = 0;
    const L = live.current;
    const { values: valuesChanged, view: viewChanged } = pending.current;
    pending.current = { values: false, view: false };
    if (valuesChanged) setValues(L.values);
    if (viewChanged) moveView({ panX: L.panX, panY: L.panY, zoom: L.zoom });
  }, [setValues, moveView]);

  const schedule = useCallback((what: 'values' | 'view') => {
    pending.current[what] = true;
    if (!flushRaf.current) flushRaf.current = requestAnimationFrame(flush);
  }, [flush]);

  /** Pan to a position, as far as the limits allow. */
  const panTo = useCallback((panX: number, panY: number) => {
    const L = live.current;
    const lim = panLimits(computeView(L), window.innerWidth, window.innerHeight);
    L.panX = clamp(panX, lim.xMin, lim.xMax);
    L.panY = clamp(panY, lim.yMin, lim.yMax);
    schedule('view');
  }, [schedule]);

  /** Zoom by `factor`, moving the canvas point at (x0, y0) to (x1, y1). */
  const zoomBy = useCallback((factor: number, x0: number, y0: number, x1 = x0, y1 = y0) => {
    const L = live.current;
    const before = computeView(L);
    const next = clamp(L.zoom * factor, Math.min(ZOOM_MIN, L.zoom), ZOOM_MAX);
    const k = next / L.zoom;
    L.zoom = next;
    const home = computeView({ ...L, panX: 0, panY: 0 });
    panTo(x1 - (x0 - before.originX) * k - home.originX, y1 - (y0 - before.originY) * k - home.originY);
  }, [panTo]);

  // ── Gesture starts ──────────────────────────────────────────────
  const beginPan = useCallback((pointerId: number, x: number, y: number, type: string) => {
    gesture.current = {
      kind: 'pan', pointerId, lastX: x, lastY: y,
      speedY: type === 'mouse' ? 2 : 1, // mouse keeps its 2× vertical travel; fingers track 1:1
    };
    if (type === 'mouse') document.body.style.cursor = 'grabbing';
  }, []);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    holdView();
    const svg = svgRef.current;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body && !svg?.contains(focused)) focused.blur();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    try { svg?.setPointerCapture(e.pointerId); } catch { /* ignore */ }

    const g = gesture.current;

    if (g.kind === 'none') {
      const handleEl = (e.target as Element).closest<SVGGElement>('[data-handle]');
      const isPrimary = e.pointerType !== 'mouse' || e.button === 0;
      if (handleEl && isPrimary) {
        const id = Number(handleEl.dataset.handle);
        const L = live.current;
        const at = L.easing.handles(L.values)[id];
        const v = computeView(L);
        gesture.current = {
          kind: 'handle', id, pointerId: e.pointerId,
          offX: e.clientX - v.toSx(at.x), offY: e.clientY - v.toSy(at.y),
        };
        setIsTouch(e.pointerType !== 'mouse');
        setTopHandle(id);
        setActiveHandle(id);
        if (e.pointerType === 'mouse') document.body.classList.add('is-dragging-handle');
        haptic(6);
      } else {
        beginPan(e.pointerId, e.clientX, e.clientY, e.pointerType);
      }
      return;
    }

    // Second finger while panning → pinch.
    if (g.kind === 'pan' && e.pointerType !== 'mouse') {
      const a = pointers.current.get(g.pointerId);
      if (!a) return;
      gesture.current = {
        kind: 'pinch', a: g.pointerId, b: e.pointerId,
        lastDist: Math.max(1, Math.hypot(a.x - e.clientX, a.y - e.clientY)),
        lastMidX: (a.x + e.clientX) / 2, lastMidY: (a.y + e.clientY) / 2,
      };
    }
    // Other extra pointers (e.g. a second finger during a handle drag) are ignored.
  };

  // ── Global move / up (registered once) ──────────────────────────
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pointers.current.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX;
      p.y = e.clientY;

      const g = gesture.current;
      const L = live.current;

      if (g.kind === 'handle' && e.pointerId === g.pointerId) {
        const v = computeView(L);
        const snap = (n: number) => (L.grid ? +(Math.round(n / L.grid) * L.grid).toFixed(4) : n);
        const next = L.easing.drag(L.values, g.id, {
          x: snap((p.x - g.offX - v.originX) / v.unitPx),
          y: snap((v.originY - (p.y - g.offY)) / v.unitPx),
        });
        if (next.every((n, i) => n === L.values[i])) return;
        L.values = next;
        if (L.grid) haptic(4); // a "detent" each time the handle clicks to a new grid point
        schedule('values');
      } else if (g.kind === 'pan' && e.pointerId === g.pointerId) {
        panTo(L.panX + p.x - g.lastX, L.panY + (p.y - g.lastY) * g.speedY);
        g.lastX = p.x;
        g.lastY = p.y;
      } else if (g.kind === 'pinch' && (e.pointerId === g.a || e.pointerId === g.b)) {
        const pa = pointers.current.get(g.a);
        const pb = pointers.current.get(g.b);
        if (!pa || !pb) return;
        const midX = (pa.x + pb.x) / 2;
        const midY = (pa.y + pb.y) / 2;
        const dist = Math.max(1, Math.hypot(pa.x - pb.x, pa.y - pb.y));
        zoomBy(dist / g.lastDist, g.lastMidX, g.lastMidY, midX, midY);
        g.lastDist = dist;
        g.lastMidX = midX;
        g.lastMidY = midY;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!pointers.current.delete(e.pointerId)) return;
      const g = gesture.current;

      if (g.kind === 'handle' && e.pointerId === g.pointerId) {
        gesture.current = { kind: 'none' };
        flush();
        keepHandlesInReach();
        setActiveHandle(null);
        document.body.classList.remove('is-dragging-handle');
      } else if (g.kind === 'pan' && e.pointerId === g.pointerId) {
        gesture.current = { kind: 'none' };
        flush();
        keepHandlesInReach();
        document.body.style.cursor = '';
      } else if (g.kind === 'pinch' && (e.pointerId === g.a || e.pointerId === g.b)) {
        // Lift one finger → keep panning with the other.
        const remainingId = e.pointerId === g.a ? g.b : g.a;
        const r = pointers.current.get(remainingId);
        if (r) beginPan(remainingId, r.x, r.y, r.type);
        else gesture.current = { kind: 'none' };
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [schedule, flush, panTo, zoomBy, beginPan, keepHandlesInReach, setActiveHandle]);

  // ── Wheel + Safari trackpad pinch (native, non-passive) ─────────
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;

    /** Zoom at the cursor's height; sideways the canvas stays where it is. */
    const zoomAtHeight = (factor: number, y: number) => {
      const { panX } = live.current;
      zoomBy(factor, 0, y);
      panTo(panX, live.current.panY);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      holdView();
      // deltaMode 1 = lines (Firefox); normalise to pixels.
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAtHeight(Math.exp(-dy * ZOOM_SENSITIVITY), e.clientY);
    };

    // WebKit-only GestureEvent (macOS trackpad pinch). On iOS the same
    // gesture is handled through pointer events, so ignore it there.
    type GestureLike = Event & { scale: number; clientY: number };
    let lastScale = 1;
    const touchActive = () => [...pointers.current.values()].some((p) => p.type === 'touch');
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      lastScale = 1;
      if (!touchActive()) holdView();
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      if (touchActive()) return;
      const { scale, clientY } = e as GestureLike;
      zoomAtHeight(scale / lastScale, clientY);
      lastScale = scale;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', onGestureStart);
    el.addEventListener('gesturechange', onGestureChange);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
    };
  }, [svgRef, zoomBy, panTo, holdView]);

  useEffect(() => () => {
    cancelAnimationFrame(flushRaf.current);
    document.body.classList.remove('is-dragging-handle');
    document.body.style.cursor = '';
  }, []);

  // ── Keyboard nudging for focused handles ────────────────────────
  const onHandleKeyDown = (id: number, e: KeyboardEvent<SVGGElement>) => {
    const dir = NUDGES[e.key];
    if (!dir) return;
    e.preventDefault();
    const step = grid ?? (e.shiftKey ? 0.1 : 0.01);
    const { x, y } = handles[id];
    setValues(easing.drag(values, id, {
      x: +(x + dir[0] * step).toFixed(4),
      y: +(y + dir[1] * step).toFixed(4),
    }));
    keepHandlesInReach();
  };

  return { topHandle, isTouch, isSnapping: grid !== null, onPointerDown, onHandleKeyDown };
}
