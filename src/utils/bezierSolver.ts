// ─────────────────────────────────────────────
//  bezierSolver – fast cubic-bezier easing evaluation.
//
//  Same approach browsers use for CSS `cubic-bezier()`: precompute the
//  polynomial coefficients and an 11-point lookup table once per curve,
//  then for each x:
//    1. table lookup + linear interpolation → very good first guess for t
//    2. Newton-Raphson (2–4 iterations) when the slope is healthy
//    3. bisection fallback when the slope is tiny (flat spots)
//  Building the solver allocates once; evaluating it allocates nothing,
//  so it can run every animation frame on low-end devices.
// ─────────────────────────────────────────────

export type EasingFn = (x: number) => number;

const TABLE_SIZE = 11;
const STEP = 1 / (TABLE_SIZE - 1);
const NEWTON_ITERATIONS = 4;
const NEWTON_MIN_SLOPE = 0.001;
const PRECISION = 1e-7;
const MAX_BISECTIONS = 24;

export function createBezierSolver(x1: number, y1: number, x2: number, y2: number): EasingFn {
  // X control points must stay in [0, 1] for x(t) to be monotonic.
  const px1 = Math.min(1, Math.max(0, x1));
  const px2 = Math.min(1, Math.max(0, x2));

  // Linear shortcut – also covers presets like "linear".
  if (px1 === y1 && px2 === y2) return (x) => x;

  const cx = 3 * px1;
  const bx = 3 * (px2 - px1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  const table = new Float64Array(TABLE_SIZE);
  for (let i = 0; i < TABLE_SIZE; i++) table[i] = sampleX(i * STEP);

  const solveT = (x: number): number => {
    // 1) Locate the table interval containing x.
    let i = 1;
    let intervalStart = 0;
    while (i < TABLE_SIZE - 1 && table[i] <= x) {
      intervalStart += STEP;
      i++;
    }
    i--;
    const span = table[i + 1] - table[i];
    const guess = intervalStart + (span > 0 ? ((x - table[i]) / span) * STEP : 0);

    // 2) Newton-Raphson from the interpolated guess.
    const initialSlope = slopeX(guess);
    if (initialSlope >= NEWTON_MIN_SLOPE) {
      let t = guess;
      for (let n = 0; n < NEWTON_ITERATIONS; n++) {
        const slope = slopeX(t);
        if (slope === 0) break;
        t -= (sampleX(t) - x) / slope;
      }
      return t;
    }
    if (initialSlope === 0) return guess;

    // 3) Bisection inside the located interval.
    let lo = intervalStart;
    let hi = intervalStart + STEP;
    let t = guess;
    for (let n = 0; n < MAX_BISECTIONS; n++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < PRECISION) break;
      if (err > 0) hi = t;
      else lo = t;
      t = (lo + hi) / 2;
    }
    return t;
  };

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return sampleY(solveT(x));
  };
}
