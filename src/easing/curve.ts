import { clamp } from '../utils';
import { createBezierSolver } from '../utils/bezierSolver';
import type { Easing, Field, Values } from './types';

// ─────────────────────────────────────────────
//  Curve – a cubic Bézier from (0, 0) to (1, 1), shaped by two handles.
// ─────────────────────────────────────────────

const Y_LIMIT = 10;
const x = (label: string, handle: number): Field => ({ label, min: 0, max: 1, decimals: 2, unit: '', handle });
const y = (label: string, handle: number): Field => ({ label, min: -Y_LIMIT, max: Y_LIMIT, decimals: 2, unit: '', handle });

const fields = [x('x1', 0), y('y1', 0), x('x2', 1), y('y2', 1)];

const clampValues = (values: Values) => values.map((v, i) => clamp(v, fields[i].min, fields[i].max));

/** y′(t) is a quadratic, so the extremes come from its roots instead of from sampling. */
function bounds([, y1, , y2]: Values) {
  let min = 0;
  let max = 1;
  const consider = (t: number) => {
    if (!(t > 0 && t < 1)) return;
    const s = 1 - t;
    const v = 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t;
    min = Math.min(min, v);
    max = Math.max(max, v);
  };
  // y′(t) / 3 = a t² + b t + c
  const a = 3 * y1 - 3 * y2 + 1;
  const b = 2 * (y2 - 2 * y1);
  const c = y1;
  if (Math.abs(a) < 1e-12) {
    if (b !== 0) consider(-c / b);
  } else {
    const root = Math.sqrt(b * b - 4 * a * c); // NaN without real roots: consider() skips it
    consider((-b + root) / (2 * a));
    consider((-b - root) / (2 * a));
  }
  return { min, max };
}

/** The same curve cut into equal steps of t; cutting a Bézier doesn't change its shape. */
function trace([x1, y1, x2, y2]: Values, segments: number) {
  const out = new Float64Array(2 + segments * 6);
  const h = 1 / segments;
  for (let axis = 0; axis < 2; axis++) {
    const p1 = axis ? y1 : x1;
    const p2 = axis ? y2 : x2;
    const at = (t: number) => ((1 + 3 * p1 - 3 * p2) * t + 3 * (p2 - 2 * p1)) * t * t + 3 * p1 * t;
    const slope = (t: number) => 3 * ((1 + 3 * p1 - 3 * p2) * t + 2 * (p2 - 2 * p1)) * t + 3 * p1;
    for (let i = 0; i < segments; i++) {
      const t0 = i * h;
      const t1 = t0 + h;
      const o = 2 + i * 6 + axis;
      out[o] = at(t0) + (slope(t0) * h) / 3;
      out[o + 2] = at(t1) - (slope(t1) * h) / 3;
      out[o + 4] = at(t1);
    }
  }
  return out;
}

export const curve: Easing = {
  type: 'curve',
  label: 'Curve',
  summary: 'One smooth move from start to finish.',
  fields,
  initial: { values: [0.42, 0, 0.58, 1], duration: 0.5, presetId: 'ease-in-out' },
  snaps: true,
  tile: { segments: 1, stretch: 1 },
  clamp: clampValues,
  solve: ([x1, y1, x2, y2]) => createBezierSolver(x1, y1, x2, y2),
  bounds,
  trace,
  handles: ([x1, y1, x2, y2]) => [{ x: x1, y: y1 }, { x: x2, y: y2 }],
  handleLabel: (i) => `Control point ${i + 1}`,
  anchors: () => [{ x: 0, y: 0 }, { x: 1, y: 1 }],
  drag: ([x1, y1, x2, y2], handle, to) => clampValues(handle === 0 ? [to.x, to.y, x2, y2] : [x1, y1, to.x, to.y]),
  marks: () => [],
};
