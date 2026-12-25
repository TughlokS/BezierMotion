import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCurve, useView, usePlayground } from '../../context/PlaygroundContext';
import type { CurveValues, HandleId } from '../../context/PlaygroundContext';
import { ZOOM_MIN, ZOOM_MAX, ZOOM_SENSITIVITY } from '../../constants';
import { computeView, panLimits } from '../../utils/viewTransform';
import type { Frame } from '../../utils/viewTransform';
import { stepSpring, SOFT_SPRING, SNAP_SPRING } from '../../utils/spring';
import type { SpringConfig } from '../../utils/spring';
import { useAnimTarget } from '../../hooks/useAnimTarget';
import { haptic } from '../../utils/haptics';

// ─────────────────────────────────────────────
//  BezierCurve – interactive SVG overlay.
//
//  Input (Pointer Events – mouse, touch and pen share one code path):
//    • drag a handle            → edit the curve (44px touch targets)
//    • drag empty space         → pan   (mouse: left or right button)
//    • two-finger pinch         → zoom + pan, anchored under the fingers
//    • wheel / trackpad pinch   → zoom, anchored at the cursor height
//    • focus a handle + arrows  → nudge it (Shift = 10×), for keyboards
//
//  Rendering: React renders the static structure once; geometry is
//  written straight to the SVG attributes. Preset changes glide with a
//  small analytic spring (no animation library); direct manipulation
//  writes instantly. Pointer updates are coalesced to one state update
//  per animation frame.
// ─────────────────────────────────────────────

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Style tokens
const CLR_CURVE       = 'var(--color-brand-base)';
const CLR_ENDPOINT    = 'var(--fg-endpoint)';
const CLR_HANDLE      = 'var(--color-brand-base)';
const CLR_HANDLE_LINE = 'var(--color-border-dark)';
const CLR_LABEL       = 'var(--color-text-muted)';

const HANDLE_HIT_R = 22;        // 44px target (Apple HIG minimum)
const PILL_OFFSET_MOUSE = 44;   // value pill sits above the handle…
const PILL_OFFSET_TOUCH = 72;   // …higher for fingers so it isn't hidden under them
const Y_LIMIT = 10;             // same range the value inputs accept

type Gesture =
  | { kind: 'none' }
  | { kind: 'handle'; id: HandleId; pointerId: number; offX: number; offY: number }
  | { kind: 'pan'; pointerId: number; lastX: number; lastY: number; speedY: number }
  | { kind: 'pinch'; a: number; b: number; lastDist: number; lastMidX: number; lastMidY: number };

// Geometry vector: p0x p0y p1x p1y p2x p2y p3x p3y pillX pillY
const G = 10;
const fmt = (n: number) => Math.round(n * 100) / 100;

interface Live {
  curve: CurveValues;
  panX: number;
  panY: number;
  zoom: number;
  frame: Frame;
  vw: number;
  vh: number;
  snap: boolean;
  snapStep: number;
}

const viewOf = (L: Live) => computeView({ frame: L.frame, panX: L.panX, panY: L.panY, zoom: L.zoom });

const BezierCurve: React.FC = () => {
  const { curveValues, setCurveValues, activeHandle, setActiveHandle, setHoveredHandle } = useCurve();
  const {
    panOffsetPx, panOffsetXPx, zoom, moveView, frame, cancelViewReset,
  } = useView();
  const { snapToGrid, snapStep } = usePlayground();

  // ── DOM refs ────────────────────────────────────────────────────
  const svgRef = useRef<SVGSVGElement>(null);
  const curveElRef = useRef<SVGPathElement>(null);
  const line1Ref = useRef<SVGPathElement>(null);
  const line2Ref = useRef<SVGPathElement>(null);
  const p0Ref = useRef<SVGCircleElement>(null);
  const p3Ref = useRef<SVGCircleElement>(null);
  const handleEls = useRef<Record<HandleId, SVGGElement | null>>({ p1: null, p2: null });
  const pillRef = useRef<SVGGElement>(null);
  const dotRef = useAnimTarget<SVGGElement>('progress');

  // ── Viewport size (the SVG covers the window) ───────────────────
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const resizing = useRef(false);
  const resizeTimer = useRef(0);
  const markResizing = useCallback(() => {
    resizing.current = true;
    window.clearTimeout(resizeTimer.current);
    resizeTimer.current = window.setTimeout(() => { resizing.current = false; }, 220);
  }, []);

  useEffect(() => {
    const onResize = () => {
      markResizing();
      setVp({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer.current);
    };
  }, [markResizing]);

  // ── View (world → screen) ───────────────────────────────────────
  const view = computeView({ frame, panX: panOffsetXPx, panY: panOffsetPx, zoom });
  const { originX, originY, unitPx, toSx, toSy } = view;

  // ── Interaction state ───────────────────────────────────────────
  const gesture = useRef<Gesture>({ kind: 'none' });
  const pointers = useRef(new Map<number, { x: number; y: number; type: string }>());
  const [topHandle, setTopHandle] = useState<HandleId>('p2'); // last-dragged handle renders on top
  const cooldown = useRef(false);   // brief "instant" window after a drag/pan ends
  const cooldownTimer = useRef(0);
  const zooming = useRef(false);    // brief "instant" window after wheel / pinch zoom
  const zoomTimer = useRef(0);
  const pillOffset = useRef(PILL_OFFSET_MOUSE);

  // Latest values for event handlers. Handlers write here first and the
  // React state catches up once per frame (see flush).
  const live = useRef<Live>({
    curve: curveValues, panX: panOffsetXPx, panY: panOffsetPx, zoom, frame,
    vw: vp.w, vh: vp.h, snap: snapToGrid, snapStep,
  });
  const pending = useRef({ curve: false, view: false });
  const flushRaf = useRef(0);

  useLayoutEffect(() => {
    const L = live.current;
    L.frame = frame;
    L.vw = vp.w;
    L.vh = vp.h;
    L.snap = snapToGrid;
    L.snapStep = snapStep;
    // Don't clobber in-flight handler values with stale state.
    if (gesture.current.kind === 'none' && !flushRaf.current) {
      L.curve = curveValues;
      L.panX = panOffsetXPx;
      L.panY = panOffsetPx;
      L.zoom = zoom;
    }
  });

  const flush = useCallback(() => {
    flushRaf.current = 0;
    const L = live.current;
    if (pending.current.curve) {
      pending.current.curve = false;
      setCurveValues(L.curve);
    }
    if (pending.current.view) {
      pending.current.view = false;
      moveView({ panX: L.panX, panY: L.panY, zoom: L.zoom });
    }
  }, [setCurveValues, moveView]);

  const schedule = useCallback(() => {
    if (!flushRaf.current) flushRaf.current = requestAnimationFrame(flush);
  }, [flush]);

  const startCooldown = useCallback(() => {
    cooldown.current = true;
    window.clearTimeout(cooldownTimer.current);
    cooldownTimer.current = window.setTimeout(() => { cooldown.current = false; }, 500);
  }, []);

  const markZooming = useCallback(() => {
    zooming.current = true;
    window.clearTimeout(zoomTimer.current);
    zoomTimer.current = window.setTimeout(() => { zooming.current = false; }, 150);
  }, []);

  /** Zoom by `factor`, keeping the world point at screen Y `anchorY` fixed (X stays centred). */
  const zoomBy = useCallback((factor: number, anchorY: number) => {
    const L = live.current;
    const s0 = L.zoom;
    const s1 = clamp(s0 * factor, Math.min(ZOOM_MIN, s0), ZOOM_MAX);
    if (s1 === s0) return;
    const k = s1 / s0;
    const v0 = computeView({ frame: L.frame, panX: L.panX, panY: L.panY, zoom: s0 });
    const v1 = computeView({ frame: L.frame, panX: 0, panY: 0, zoom: s1 });
    const lim = panLimits(v1, L.vw, L.vh);
    const oy1 = anchorY - (anchorY - v0.originY) * k;
    L.zoom = s1;
    L.panY = clamp(oy1 - v1.baseOriginY, lim.yMin, lim.yMax);
    L.panX = clamp(L.panX, lim.xMin, lim.xMax);
    pending.current.view = true;
    markZooming();
    schedule();
  }, [markZooming, schedule]);

  // ── Gesture starts ──────────────────────────────────────────────
  const endHandleDrag = useCallback(() => {
    setActiveHandle(null);
    document.body.classList.remove('is-dragging-handle');
    startCooldown();
  }, [setActiveHandle, startCooldown]);

  const beginPan = useCallback((pointerId: number, x: number, y: number, type: string) => {
    gesture.current = {
      kind: 'pan', pointerId, lastX: x, lastY: y,
      speedY: type === 'mouse' ? 2 : 1, // mouse keeps its 2× vertical travel; fingers track 1:1
    };
    if (type === 'mouse') document.body.style.cursor = 'grabbing';
  }, []);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    cancelViewReset();
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body && !svgRef.current?.contains(focused)) focused.blur();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    try { svgRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }

    const g = gesture.current;

    if (g.kind === 'none') {
      const handleEl = (e.target as Element).closest<SVGGElement>('[data-handle]');
      const isPrimary = e.pointerType !== 'mouse' || e.button === 0;
      if (handleEl && isPrimary) {
        const id = handleEl.dataset.handle as HandleId;
        const v = viewOf(live.current);
        const c = live.current.curve;
        const hx = v.toSx(id === 'p1' ? c[0] : c[2]);
        const hy = v.toSy(id === 'p1' ? c[1] : c[3]);
        gesture.current = { kind: 'handle', id, pointerId: e.pointerId, offX: e.clientX - hx, offY: e.clientY - hy };
        pillOffset.current = e.pointerType === 'mouse' ? PILL_OFFSET_MOUSE : PILL_OFFSET_TOUCH;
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
      const midX = (a.x + e.clientX) / 2;
      const midY = (a.y + e.clientY) / 2;
      gesture.current = {
        kind: 'pinch', a: g.pointerId, b: e.pointerId,
        lastDist: Math.max(1, Math.hypot(a.x - e.clientX, a.y - e.clientY)),
        lastMidX: midX, lastMidY: midY,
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

      if (g.kind === 'handle') {
        if (e.pointerId !== g.pointerId) return;
        const v = viewOf(live.current);
        const bx = (p.x - g.offX - v.originX) / v.unitPx;
        const by = (v.originY - (p.y - g.offY)) / v.unitPx;
        const snap = (n: number) => (L.snap ? +(Math.round(n / L.snapStep) * L.snapStep).toFixed(4) : n);
        const nx = clamp(snap(bx), 0, 1);
        const ny = clamp(snap(by), -Y_LIMIT, Y_LIMIT);
        const c = L.curve;
        const [ox, oy] = g.id === 'p1' ? [c[0], c[1]] : [c[2], c[3]];
        if (nx === ox && ny === oy) return;
        L.curve = g.id === 'p1' ? [nx, ny, c[2], c[3]] : [c[0], c[1], nx, ny];
        pending.current.curve = true;
        if (L.snap) haptic(4); // a "detent" each time the handle clicks to a new grid point
        schedule();
      } else if (g.kind === 'pan') {
        if (e.pointerId !== g.pointerId) return;
        const dx = p.x - g.lastX;
        const dy = (p.y - g.lastY) * g.speedY;
        g.lastX = p.x;
        g.lastY = p.y;
        const lim = panLimits(viewOf(live.current), L.vw, L.vh);
        L.panX = clamp(L.panX + dx, lim.xMin, lim.xMax);
        L.panY = clamp(L.panY + dy, lim.yMin, lim.yMax);
        pending.current.view = true;
        schedule();
      } else if (g.kind === 'pinch') {
        if (e.pointerId !== g.a && e.pointerId !== g.b) return;
        const pa = pointers.current.get(g.a);
        const pb = pointers.current.get(g.b);
        if (!pa || !pb) return;
        const midX = (pa.x + pb.x) / 2;
        const midY = (pa.y + pb.y) / 2;
        const dist = Math.max(1, Math.hypot(pa.x - pb.x, pa.y - pb.y));
        const v0 = viewOf(live.current);
        const s1 = clamp(L.zoom * (dist / g.lastDist), Math.min(ZOOM_MIN, L.zoom), ZOOM_MAX);
        const k = s1 / L.zoom;
        // Keep the world point under the previous midpoint under the new midpoint.
        const ox1 = midX - (g.lastMidX - v0.originX) * k;
        const oy1 = midY - (g.lastMidY - v0.originY) * k;
        const v1 = computeView({ frame: L.frame, panX: 0, panY: 0, zoom: s1 });
        const lim = panLimits(v1, L.vw, L.vh);
        L.zoom = s1;
        L.panX = clamp(ox1 - (v1.centerX - v1.unitPx / 2), lim.xMin, lim.xMax);
        L.panY = clamp(oy1 - v1.baseOriginY, lim.yMin, lim.yMax);
        g.lastDist = dist;
        g.lastMidX = midX;
        g.lastMidY = midY;
        pending.current.view = true;
        markZooming();
        schedule();
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!pointers.current.has(e.pointerId)) return;
      pointers.current.delete(e.pointerId);
      const g = gesture.current;

      if (g.kind === 'handle' && e.pointerId === g.pointerId) {
        gesture.current = { kind: 'none' };
        endHandleDrag();
      } else if (g.kind === 'pan' && e.pointerId === g.pointerId) {
        gesture.current = { kind: 'none' };
        document.body.style.cursor = '';
        startCooldown();
      } else if (g.kind === 'pinch' && (e.pointerId === g.a || e.pointerId === g.b)) {
        // Lift one finger → keep panning with the other.
        const remainingId = e.pointerId === g.a ? g.b : g.a;
        const r = pointers.current.get(remainingId);
        if (r) beginPan(remainingId, r.x, r.y, r.type);
        else gesture.current = { kind: 'none' };
        startCooldown();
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
  }, [schedule, endHandleDrag, startCooldown, markZooming, beginPan]);

  // ── Wheel + Safari trackpad pinch (native, non-passive) ─────────
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelViewReset();
      // deltaMode 1 = lines (Firefox); normalise to pixels.
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomBy(Math.exp(-dy * ZOOM_SENSITIVITY), e.clientY);
    };

    // WebKit-only GestureEvent (macOS trackpad pinch). On iOS the same
    // gesture is handled through pointer events, so ignore it there.
    type GestureLike = Event & { scale: number; clientY: number };
    let lastScale = 1;
    const touchActive = () => {
      for (const p of pointers.current.values()) if (p.type === 'touch') return true;
      return false;
    };
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      lastScale = 1;
      if (!touchActive()) cancelViewReset();
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      if (touchActive()) return;
      const ge = e as GestureLike;
      const factor = ge.scale / lastScale;
      lastScale = ge.scale;
      zoomBy(factor, ge.clientY);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', onGestureStart);
    el.addEventListener('gesturechange', onGestureChange);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
    };
  }, [zoomBy, cancelViewReset]);

  // ── Keyboard nudging for focused handles ────────────────────────
  const onHandleKeyDown = (h: HandleId) => (e: React.KeyboardEvent<SVGGElement>) => {
    const keys: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
    };
    const dir = keys[e.key];
    if (!dir) return;
    e.preventDefault();
    const step = snapToGrid ? snapStep : e.shiftKey ? 0.1 : 0.01;
    const c = curveValues;
    const i = h === 'p1' ? 0 : 2;
    const next = [...c] as CurveValues;
    next[i] = clamp(+(c[i] + dir[0] * step).toFixed(4), 0, 1);
    next[i + 1] = clamp(+(c[i + 1] + dir[1] * step).toFixed(4), -Y_LIMIT, Y_LIMIT);
    setCurveValues(next);
  };

  // ── Geometry: targets from state, written by spring or instantly ─
  const [x1, y1, x2, y2] = curveValues;
  const renderHandle: HandleId = activeHandle ?? topHandle;
  const p0x = toSx(0), p0y = toSy(0);
  const p3x = toSx(1), p3y = toSy(1);

  const target = useRef(new Float64Array(G));
  const display = useRef(new Float64Array(G));
  const velocity = useRef(new Float64Array(G));
  const animRaf = useRef(0);
  const springCfg = useRef<SpringConfig>(SOFT_SPRING);
  const mounted = useRef(false);
  const prevFrame = useRef(frame);
  const prevView = useRef({ originX, originY, unitPx });

  const writeGeometry = useCallback((g: Float64Array) => {
    const a0 = fmt(g[0]), a1 = fmt(g[1]), b0 = fmt(g[2]), b1 = fmt(g[3]);
    const c0 = fmt(g[4]), c1 = fmt(g[5]), d0 = fmt(g[6]), d1 = fmt(g[7]);
    curveElRef.current?.setAttribute('d', `M ${a0} ${a1} C ${b0} ${b1}, ${c0} ${c1}, ${d0} ${d1}`);
    line1Ref.current?.setAttribute('d', `M ${a0} ${a1} L ${b0} ${b1}`);
    line2Ref.current?.setAttribute('d', `M ${d0} ${d1} L ${c0} ${c1}`);
    p0Ref.current?.setAttribute('transform', `translate(${a0} ${a1})`);
    p3Ref.current?.setAttribute('transform', `translate(${d0} ${d1})`);
    handleEls.current.p1?.setAttribute('transform', `translate(${b0} ${b1})`);
    handleEls.current.p2?.setAttribute('transform', `translate(${c0} ${c1})`);
    pillRef.current?.setAttribute('transform', `translate(${fmt(g[8])} ${fmt(g[9])})`);
  }, []);

  const runSpring = useCallback(() => {
    if (animRaf.current) return;
    const out = new Float64Array(2);
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
      last = now;
      const d = display.current, v = velocity.current, t = target.current;
      const cfg = springCfg.current;
      let moving = false;
      for (let i = 0; i < G; i++) {
        stepSpring(d[i], v[i], t[i], cfg, dt, out);
        d[i] = out[0];
        v[i] = out[1];
        if (Math.abs(d[i] - t[i]) > 0.05 || Math.abs(v[i]) > 1) moving = true;
      }
      if (!moving) {
        d.set(t);
        v.fill(0);
      }
      writeGeometry(d);
      animRaf.current = moving ? requestAnimationFrame(step) : 0;
    };
    animRaf.current = requestAnimationFrame(step);
  }, [writeGeometry]);

  useLayoutEffect(() => {
    const handleIdx = renderHandle === 'p1' ? 2 : 4;
    const t = target.current;
    t[0] = p0x; t[1] = p0y;
    t[2] = toSx(x1); t[3] = toSy(y1);
    t[4] = toSx(x2); t[5] = toSy(y2);
    t[6] = p3x; t[7] = p3y;
    t[8] = t[handleIdx];
    t[9] = t[handleIdx + 1] - pillOffset.current;

    if (prevFrame.current !== frame) {
      prevFrame.current = frame;
      markResizing();
    }

    // When the view itself moves, carry the drawn curve along with it, so the
    // spring only ever animates the curve and never trails behind the grid.
    const from = prevView.current;
    const viewMoved = from.originX !== originX || from.originY !== originY || from.unitPx !== unitPx;
    if (viewMoved) {
      const d = display.current, v = velocity.current, k = unitPx / from.unitPx;
      for (let i = 0; i < G; i += 2) {
        d[i] = originX + (d[i] - from.originX) * k;
        d[i + 1] = originY + (d[i + 1] - from.originY) * k;
        v[i] *= k;
        v[i + 1] *= k;
      }
      prevView.current = { originX, originY, unitPx };
    }

    const interactive =
      gesture.current.kind !== 'none' || cooldown.current || zooming.current || resizing.current;
    const snapDragging = snapToGrid && activeHandle !== null;

    if (!mounted.current || (interactive && !snapDragging)) {
      mounted.current = true;
      if (animRaf.current) {
        cancelAnimationFrame(animRaf.current);
        animRaf.current = 0;
      }
      display.current.set(t);
      velocity.current.fill(0);
      writeGeometry(display.current);
      return;
    }

    if (viewMoved) writeGeometry(display.current);
    springCfg.current = snapDragging ? SNAP_SPRING : SOFT_SPRING;
    runSpring();
  });

  // Cleanup any pending frames/timers on unmount.
  useEffect(() => () => {
    cancelAnimationFrame(animRaf.current);
    cancelAnimationFrame(flushRaf.current);
    window.clearTimeout(cooldownTimer.current);
    window.clearTimeout(zoomTimer.current);
    document.body.classList.remove('is-dragging-handle');
    document.body.style.cursor = '';
  }, []);

  const pillX = renderHandle === 'p1' ? x1 : x2;
  const pillY = renderHandle === 'p1' ? y1 : y2;

  // Axis labels sit closer to the curve when it's small (phones), so they
  // stay inside the stage margins instead of running off-screen.
  const labelGapX = clamp(Math.round(unitPx * 0.1), 28, 48);
  const labelGapY = clamp(Math.round(unitPx * 0.1), 30, 48);
  const labelProgressX = (p0x + p3x) / 2;
  const labelProgressY = p0y + labelGapY;
  const labelTimeX     = p0x - labelGapX;
  const labelTimeY     = (p0y + p3y) / 2;

  const order: HandleId[] = topHandle === 'p2' ? ['p1', 'p2'] : ['p2', 'p1'];

  return (
    <svg
      ref={svgRef}
      className="bezier-curve-overlay bezier-curve-overlay--pannable"
      aria-label="Bezier curve editor – drag to pan, pinch or scroll to zoom, drag handles to adjust the curve"
      onPointerDown={onPointerDown}
      onContextMenu={e => e.preventDefault()}
      style={{
        '--origin-x': `${originX}px`,
        '--origin-y': `${originY}px`,
        '--unit-px': `${unitPx}px`,
      } as React.CSSProperties}
    >
      {/* ── Handle guide lines (dashed) ── */}
      <path ref={line1Ref} stroke={CLR_HANDLE_LINE} strokeWidth={1.5} strokeDasharray="5 4" fill="none" />
      <path ref={line2Ref} stroke={CLR_HANDLE_LINE} strokeWidth={1.5} strokeDasharray="5 4" fill="none" />

      {/* ── Cubic bezier curve ── */}
      <path ref={curveElRef} stroke={CLR_CURVE} strokeWidth={3.5} fill="none" strokeLinecap="round" />

      {/* ── Animation visualizer dot (positioned by the animation engine) ── */}
      <g className="bezier-visualizer-dot" ref={dotRef}>
        <circle className="bezier-visualizer-dot__shadow" cx={0} cy={2} r={8.2} />
        <circle cx={0} cy={0} r={7.2} />
      </g>

      {/* ── Fixed endpoints P0 (0,0) and P3 (1,1) ── */}
      <circle ref={p0Ref} className="bezier-endpoint" r={8} fill={CLR_ENDPOINT} />
      <circle ref={p3Ref} className="bezier-endpoint" r={8} fill={CLR_ENDPOINT} />

      {/* ── Draggable control handles — last-dragged renders on top ── */}
      {order.map(h => (
        <g
          key={h}
          ref={el => { handleEls.current[h] = el; }}
          className={`bezier-handle-group${activeHandle === h ? ' is-active' : ''}`}
          data-handle={h}
          tabIndex={0}
          role="button"
          aria-label={`Control point ${h === 'p1' ? 1 : 2}: drag, or use arrow keys to adjust (Shift for bigger steps)`}
          onKeyDown={onHandleKeyDown(h)}
          onPointerEnter={e => { if (e.pointerType === 'mouse') setHoveredHandle(h); }}
          onPointerLeave={e => { if (e.pointerType === 'mouse') setHoveredHandle(null); }}
          onFocus={() => setHoveredHandle(h)}
          onBlur={() => setHoveredHandle(null)}
        >
          <circle className="bezier-handle-hit" r={HANDLE_HIT_R} fill="transparent" />
          <circle className="bezier-handle" r={12} fill="transparent" stroke={CLR_HANDLE} strokeWidth={2.5} />
          <circle r={3.5} fill={CLR_HANDLE} pointerEvents="none" />
        </g>
      ))}

      {/* ── Drag value pill popup ── */}
      <g ref={pillRef} className={`bezier-value-pill${activeHandle ? ' is-visible' : ''}`} aria-hidden="true">
        <rect className="bezier-value-pill__bg" x="-44" y="-13" width="88" height="26" />
        <text className="bezier-value-pill__text" x="-21" y="0">{pillX.toFixed(2)}</text>
        <line className="bezier-value-pill__separator" x1="0" y1="-5" x2="0" y2="5" />
        <text className="bezier-value-pill__text" x="21" y="0">{pillY.toFixed(2)}</text>
      </g>

      {/* ── TIME (T) axis label ── */}
      <text
        x={labelProgressX} y={labelProgressY}
        textAnchor="middle"
        fill={CLR_LABEL}
        fontSize="10" fontFamily="Inter, system-ui" fontWeight="700"
        letterSpacing="0.14em"
        pointerEvents="none"
      >
        TIME (T)
      </text>

      {/* ── PROGRESS (Y) axis label – rotated 90° CCW ── */}
      <text
        x={labelTimeX} y={labelTimeY}
        textAnchor="middle"
        fill={CLR_LABEL}
        fontSize="10" fontFamily="Inter, system-ui" fontWeight="700"
        letterSpacing="0.14em"
        transform={`rotate(-90 ${labelTimeX} ${labelTimeY})`}
        pointerEvents="none"
      >
        PROGRESS (Y)
      </text>
    </svg>
  );
};

export default BezierCurve;
