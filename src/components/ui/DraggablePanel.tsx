import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './DraggablePanel.css';

// ─────────────────────────────────────────────────────────
//  DraggablePanel – wraps any panel with a drag-handle line
//  at the top-center. Users drag from that area to reposition
//  the panel. If dropped within SNAP_RADIUS of origin it
//  springs back. Position resets on resize / reload.
//
//  Pointer Events + pointer capture, so mouse, pen and touch
//  (e.g. iPad) all work, and the drag can't be "lost" when the
//  pointer leaves the window. The live position is written
//  straight to the element's transform once per frame instead
//  of going through React state on every move.
// ─────────────────────────────────────────────────────────

const SNAP_RADIUS = 60;  // px – distance from (0,0) that triggers snap-back
const KEEP_VISIBLE = 60; // px of the panel that always stays on screen horizontally
const HANDLE_ROOM = 44;  // px – the grab strip always stays reachable vertically

interface Props {
  /** Stable id used for the wrapper element */
  id: string;
  children: React.ReactNode;
  /** Extra class name(s) forwarded to the wrapper div */
  className?: string;
  /** When true, adds translateY(-50%) so the panel is vertically centered
   *  at its CSS top value (used for the presets panel). */
  centerY?: boolean;
}

interface Rect { top: number; left: number; width: number; height: number; }

interface DragSession {
  pointerId: number;
  startX: number;
  startY: number;
  fromX: number;
  fromY: number;
  /** Viewport rect at offset (0,0), captured once at pointerdown so the
   *  clamping math never reads the live, already-offset rect. */
  home: Rect;
  /** Has the panel left the snap zone during this drag? Prevents the ghost
   *  glow from firing the instant the panel is picked up. */
  leftSnapZone: boolean;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

const DraggablePanel: React.FC<Props> = ({ id, children, className = '', centerY = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [isNearSnap, setIsNearSnap] = useState(false);
  // Ghost outline – HOME position in the viewport, shown while dragging
  const [ghostRect, setGhostRect] = useState<Rect | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<DragSession | null>(null);
  const rafRef = useRef(0);
  const settleTimerRef = useRef(0);

  const applyTransform = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const { x, y } = offsetRef.current;
    el.style.transform = centerY
      ? `translateY(-50%) translate(${x}px, ${y}px)`
      : `translate(${x}px, ${y}px)`;
  }, [centerY]);

  // Initial / centerY-change transform
  useLayoutEffect(applyTransform, [applyTransform]);

  // Snap-back: the settling class (with its transition) and the new transform
  // land in the same style recalc, so the browser animates the move.
  useLayoutEffect(() => {
    if (isSettling) applyTransform();
  }, [isSettling, applyTransform]);

  // ── Reset offset on window resize (layouts change, old offsets are meaningless)
  useEffect(() => {
    const handleResize = () => {
      if (dragRef.current) return;
      if (offsetRef.current.x === 0 && offsetRef.current.y === 0) return;
      offsetRef.current = { x: 0, y: 0 };
      applyTransform();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [applyTransform]);

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    window.clearTimeout(settleTimerRef.current);
  }, []);

  // ── Pointer down on the drag handle ─────────────────────
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const el = wrapperRef.current;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = el.getBoundingClientRect();
    const { x, y } = offsetRef.current;
    const home = { top: rect.top - y, left: rect.left - x, width: rect.width, height: rect.height };

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      fromX: x,
      fromY: y,
      home,
      leftSnapZone: false,
    };
    window.clearTimeout(settleTimerRef.current);
    setGhostRect(home);
    setIsDragging(true);
    setIsSettling(false);
    setIsNearSnap(false);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const { home } = d;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Keep KEEP_VISIBLE px on screen horizontally and the grab strip reachable vertically
    const x = clamp(d.fromX + e.clientX - d.startX, KEEP_VISIBLE - home.width - home.left, vw - KEEP_VISIBLE - home.left);
    const y = clamp(d.fromY + e.clientY - d.startY, -home.top, vh - HANDLE_ROOM - home.top);
    offsetRef.current = { x, y };

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        applyTransform();
      });
    }

    const dist = Math.hypot(x, y);
    if (dist >= SNAP_RADIUS) d.leftSnapZone = true;
    setIsNearSnap(d.leftSnapZone && dist < SNAP_RADIUS); // bails out when unchanged
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    dragRef.current = null;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    setIsDragging(false);
    setGhostRect(null);
    setIsNearSnap(false);

    const { x, y } = offsetRef.current;
    const dist = Math.hypot(x, y);
    if (dist > 0 && dist < SNAP_RADIUS) {
      // Spring back to origin (transform applied by the isSettling layout effect)
      offsetRef.current = { x: 0, y: 0 };
      setIsSettling(true);
      settleTimerRef.current = window.setTimeout(() => setIsSettling(false), 400);
    } else {
      applyTransform(); // keep wherever it was dropped
    }
  };

  // ── Class list ──────────────────────────────────────────
  const classList = [
    'draggable-panel',
    className,
    isDragging ? 'draggable-panel--dragging' : '',
    isSettling ? 'draggable-panel--settling' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {/* Ghost outline rendered at original position while dragging */}
      {isDragging && ghostRect && (
        <div
          className={`drag-ghost${isNearSnap ? ' drag-ghost--near-snap' : ''}`}
          style={{
            top: ghostRect.top,
            left: ghostRect.left,
            width: ghostRect.width,
            height: ghostRect.height,
          }}
          aria-hidden="true"
        />
      )}

      <div ref={wrapperRef} id={`draggable-${id}`} className={classList}>
        {/* Drag handle – only this area initiates dragging */}
        <div
          className="drag-handle"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          role="presentation"
          aria-hidden="true"
        >
          <div className="drag-handle__line" />
        </div>

        {/* Panel content – pointer-events disabled during drag (via CSS) to
            prevent accidental clicks on inputs / buttons */}
        <div className="draggable-panel__content">{children}</div>
      </div>
    </>
  );
};

export default DraggablePanel;
