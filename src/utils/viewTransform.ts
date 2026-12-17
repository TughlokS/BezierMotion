import {
  BEZIER_UNIT_PX, MIN_BEZIER_UNIT_PX,
  VIEW_MARGIN_X, VIEW_MARGIN_TOP, VIEW_MARGIN_BOTTOM,
} from '../constants';

// ─────────────────────────────────────────────
//  viewTransform – single source of truth for the
//  world (bezier) → screen (px) mapping shared by the
//  SVG curve overlay and the canvas dot grid.
//
//  The curve lives inside a "stage" frame: the part of the screen not
//  covered by toolbars, docks or panels (measured from the layout). At
//  zoom = 1 the unit box is centred in that frame and sized to fit it,
//  up to BEZIER_UNIT_PX – so a 320px phone and a 4K monitor both open
//  with the whole curve visible.
//
//  X: centred in the frame; panX is a manual offset from centre.
//  Y: fixed zoom=1 reference + panY, so vertical zoom can stay
//     anchored at the cursor / pinch point.
// ─────────────────────────────────────────────

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ViewParams {
  frame: Frame;
  panX: number;
  panY: number;
  zoom: number;
}

export interface View {
  /** current screen position of bezier (0,0) */
  originX: number;
  originY: number;
  /** px per 1.0 bezier unit at the current zoom */
  unitPx: number;
  /** px between adjacent dots at the current zoom */
  dotPx: number;
  /** px per unit at zoom = 1 for this frame */
  baseUnitPx: number;
  /** screen Y of bezier (0,0) at zoom = 1 with no pan */
  baseOriginY: number;
  /** horizontal centre of the stage frame */
  centerX: number;
  toSx: (bx: number) => number;
  toSy: (by: number) => number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Unit size (px) that fits the unit box plus label margins inside `frame`. */
export function baseUnitFor(frame: Frame): number {
  const fitW = frame.w - 2 * VIEW_MARGIN_X;
  const fitH = frame.h - VIEW_MARGIN_TOP - VIEW_MARGIN_BOTTOM;
  return clamp(Math.floor(Math.min(fitW, fitH)), MIN_BEZIER_UNIT_PX, BEZIER_UNIT_PX);
}

export function computeView({ frame, panX, panY, zoom }: ViewParams): View {
  const baseUnitPx = baseUnitFor(frame);
  const unitPx = baseUnitPx * zoom;
  const dotPx = unitPx / 10;
  const centerX = frame.x + frame.w / 2;
  const originX = centerX - unitPx / 2 + panX;
  // Box centred vertically in the frame (minus label margins) at zoom = 1.
  const innerTop = frame.y + VIEW_MARGIN_TOP;
  const innerH = frame.h - VIEW_MARGIN_TOP - VIEW_MARGIN_BOTTOM;
  const baseOriginY = Math.round(innerTop + innerH / 2 + baseUnitPx / 2);
  const originY = baseOriginY + panY;
  return {
    originX,
    originY,
    unitPx,
    dotPx,
    baseUnitPx,
    baseOriginY,
    centerX,
    toSx: (bx: number) => originX + bx * unitPx,
    toSy: (by: number) => originY - by * unitPx,
  };
}

/**
 * Pan limits for a given view inside a viewport of size w × h.
 * X: until the box is fully off-screen (P0 at the right edge / P3 at the left edge).
 * Y: until P0 reaches the top edge / P3 reaches the bottom edge.
 */
export function panLimits(view: View, w: number, h: number) {
  const half = view.unitPx / 2;
  return {
    xMin: -(view.centerX + half),
    xMax: w - view.centerX + half,
    yMin: -view.baseOriginY,
    yMax: h + view.unitPx - view.baseOriginY,
  };
}
