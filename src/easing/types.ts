import type { EasingFn } from '../utils/bezierSolver';

// ─────────────────────────────────────────────
//  An easing is a type plus a short list of numbers. Each type is described
//  by one Easing object; the canvas, the value fields, the preset cards and
//  the previews only ever talk to that description, so none of them needs to
//  know which type it is showing.
// ─────────────────────────────────────────────

export type EasingType = 'curve' | 'spring' | 'bounce';

/** curve: x1 y1 x2 y2 · spring: bounciness %, speed % · bounce: bounces, height % */
export type Values = readonly number[];

/** A position on the canvas: x is time and y is progress, both 0–1 from start to end. */
export interface Point {
  x: number;
  y: number;
}

export interface Field {
  label: string;
  min: number;
  max: number;
  decimals: number;
  unit: '' | '%';
  /** The handle that changes this value, if there is one */
  handle: number | null;
  /** Small whole numbers get − and + buttons */
  stepper?: boolean;
}

export interface Easing {
  type: EasingType;
  label: string;
  /** One line that says what the motion does */
  summary: string;
  fields: readonly Field[];
  /** Used until the type has been edited */
  initial: { values: Values; duration: number; presetId: string };

  /** Its handles can snap to the grid */
  snaps: boolean;
  /** Small drawings: segments that are enough, and how wide to stretch the unit box */
  tile: { segments: number; stretch: number };

  /** Keep every value within its limits. When two values can't go together, `edited` wins. */
  clamp: (values: Values, edited?: number) => number[];
  solve: (values: Values) => EasingFn;
  /** Lowest and highest progress reached */
  bounds: (values: Values) => { min: number; max: number };
  /** The line as cubic Béziers: x, y of the start, then three points per segment. */
  trace: (values: Values, segments: number) => Float64Array;

  /** Draggable points */
  handles: (values: Values) => Point[];
  handleLabel: (index: number) => string;
  /** Where each handle's dashed guide starts */
  anchors: (values: Values) => Point[];
  /** The values after moving a handle to `to` */
  drag: (values: Values, handle: number, to: Point) => number[];
  /** Small dots that show the rest of the pattern */
  marks: (values: Values) => Point[];
}
