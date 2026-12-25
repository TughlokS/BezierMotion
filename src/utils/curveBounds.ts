import type { BezierCP } from '../context/PlaygroundContext';

/**
 * Exact vertical bounds of the unit cubic bezier (0,0)→(1,1).
 * y'(t) is a quadratic, so the extrema are its roots in (0,1) – solved in
 * closed form instead of sampling the curve.
 */
export function getCurveYBounds(cp1: BezierCP, cp2: BezierCP): { minY: number; maxY: number } {
  const y1 = cp1.Y;
  const y2 = cp2.Y;
  let minY = 0;
  let maxY = 1;
  const yAt = (t: number) => {
    const mt = 1 - t;
    return 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t;
  };
  const consider = (t: number) => {
    if (t > 0 && t < 1) {
      const y = yAt(t);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  };
  // y'(t)/3 = A t² + B t + C
  const a = y1, b = y2 - y1, c = 1 - y2;
  const A = a - 2 * b + c;
  const B = 2 * (b - a);
  const C = a;
  if (Math.abs(A) < 1e-12) {
    if (Math.abs(B) > 1e-12) consider(-C / B);
  } else {
    const disc = B * B - 4 * A * C;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      consider((-B + sq) / (2 * A));
      consider((-B - sq) / (2 * A));
    }
  }
  return { minY, maxY };
}
