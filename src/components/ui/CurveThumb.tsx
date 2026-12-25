import React from 'react';
import type { BezierCP } from '../../context/PlaygroundContext';
import { getCurveYBounds } from '../../utils/curveBounds';

// ─────────────────────────────────────────────
//  CurveThumb – a small drawing of a curve, scaled so overshoot always fits.
//  The two dotted lines mark the start and end levels, so a curve that goes
//  past them reads as overshoot instead of as a taller curve.
// ─────────────────────────────────────────────

const PAD = 0.14;

const CurveThumb: React.FC<{ cp1: BezierCP; cp2: BezierCP }> = React.memo(({ cp1, cp2 }) => {
  const { minY, maxY } = getCurveYBounds(cp1, cp2);
  return (
    <svg
      className="curve-thumb"
      viewBox={`${-PAD} ${1 - maxY - PAD} ${1 + 2 * PAD} ${maxY - minY + 2 * PAD}`}
      aria-hidden="true"
    >
      <path className="curve-thumb__levels" d="M 0 1 H 1 M 0 0 H 1" />
      <path className="curve-thumb__path" d={`M 0 1 C ${cp1.X} ${1 - cp1.Y} ${cp2.X} ${1 - cp2.Y} 1 0`} />
    </svg>
  );
});
CurveThumb.displayName = 'CurveThumb';

export default CurveThumb;
