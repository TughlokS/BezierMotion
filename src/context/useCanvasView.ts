import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Point } from '../easing';
import { tween } from '../utils/spring';
import type { TweenHandle } from '../utils/spring';
import { fitView, pointsInView, sameView } from '../utils/viewTransform';
import type { Frame, PanZoom } from '../utils/viewTransform';

export interface ViewState {
  panOffsetPx: number;
  panOffsetXPx: number;
  zoom: number;
  /** the user panned or zoomed */
  moveView: (v: PanZoom) => void;
  /** Stage rectangle (viewport px) the curve is fitted and centred in */
  frame: Frame;
  setFrame: (f: Frame) => void;
  /** true when the user moved the view — drives Reset view */
  canResetView: boolean;
  /** animate pan + zoom back to the view that fits the curve (no-op if already there) */
  resetView: () => void;
  /** stop a view that is still gliding, because the user takes hold of the canvas */
  holdView: () => void;
}

/**
 * Pan, zoom and the stage they apply to. Until the user moves it, the view is
 * derived: whatever fits the `fitted` handles in the current frame. That way it
 * follows resizes and dock folds for free.
 *
 * Also returns `bringIntoView`, for when the handles jump somewhere new, and
 * `keepInReach`, for when the user lets go of the canvas.
 */
export function useCanvasView(handles: readonly Point[]) {
  const [movedView, setMovedView] = useState<PanZoom | null>(null);
  const [fitted, setFitted] = useState(handles);
  const [isFitting, setIsFitting] = useState(false);
  const [frame, setFrameState] = useState<Frame>(() => ({
    x: 0, y: 0, w: window.innerWidth, h: window.innerHeight,
  }));
  const setFrame = useCallback((f: Frame) => {
    setFrameState((prev) => (prev.x === f.x && prev.y === f.y && prev.w === f.w && prev.h === f.h ? prev : f));
  }, []);

  const view = useMemo(() => movedView ?? fitView(frame, fitted), [movedView, frame, fitted]);
  const isMovedByUser = movedView !== null && !isFitting;
  const canResetView = useMemo(
    () => isMovedByUser && !sameView(view, fitView(frame, handles)),
    [view, frame, handles, isMovedByUser],
  );

  // Mirrors so the callbacks below can stay stable.
  const latest = useRef({ view, frame, isMovedByUser, isFitting, handles });
  useEffect(() => {
    latest.current = { view, frame, isMovedByUser, isFitting, handles };
  }, [view, frame, isMovedByUser, isFitting, handles]);
  const fitAnim = useRef<TweenHandle | null>(null);
  useEffect(() => () => fitAnim.current?.stop(), []);

  /** Glide to the view that fits `points`. */
  const fitTo = useCallback((points: readonly Point[]) => {
    fitAnim.current?.stop();
    fitAnim.current = null;
    const from = latest.current.view;
    const settle = () => {
      fitAnim.current = null;
      setFitted(points);
      setMovedView(null);
      setIsFitting(false);
    };
    if (sameView(from, fitView(latest.current.frame, points))) return settle();
    setIsFitting(true);
    setMovedView(from);
    fitAnim.current = tween((p) => {
      const to = fitView(latest.current.frame, points); // the frame can change on the way
      setMovedView({
        panX: from.panX + (to.panX - from.panX) * p,
        panY: from.panY + (to.panY - from.panY) * p,
        zoom: from.zoom + (to.zoom - from.zoom) * p,
      });
    }, settle);
  }, []);

  const resetView = useCallback(() => fitTo(latest.current.handles), [fitTo]);

  const holdView = useCallback(() => {
    fitAnim.current?.stop();
    fitAnim.current = null;
  }, []);

  const moveView = useCallback((next: PanZoom) => {
    latest.current = { ...latest.current, view: next, isMovedByUser: true, isFitting: false };
    setIsFitting(false);
    setMovedView(next);
  }, []);

  /** A view the user chose stays, as long as the new handles are in it. */
  const bringIntoView = useCallback((points: readonly Point[]) => {
    const { view: current, frame: f, isMovedByUser: moved } = latest.current;
    if (!moved || !pointsInView(f, current, points)) fitTo(points);
  }, [fitTo]);

  /**
   * Zooms out if a handle was left under a toolbar, or finishes a glide that was
   * held. A view the user chose stays.
   */
  const keepInReach = useCallback((points: readonly Point[]) => {
    const { view: current, frame: f, isMovedByUser: moved, isFitting: held } = latest.current;
    if (!moved && (held || !pointsInView(f, current, points))) fitTo(points);
  }, [fitTo]);

  const state = useMemo<ViewState>(() => ({
    panOffsetPx: view.panY,
    panOffsetXPx: view.panX,
    zoom: view.zoom,
    moveView,
    frame, setFrame,
    canResetView, resetView, holdView,
  }), [view, moveView, frame, setFrame, canResetView, resetView, holdView]);

  return { view: state, bringIntoView, keepInReach };
}
