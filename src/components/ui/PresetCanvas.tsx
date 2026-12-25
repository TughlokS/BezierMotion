import React from 'react';
import type { BezierCP } from '../../context/PlaygroundContext';
import { getCurveYBounds } from '../../utils/curveBounds';

// ─────────────────────────────────────────────
//  PresetCanvas – a preset drawn as a small piece of the editor: the curve
//  with its two end points, plus the handles while the card is hovered or
//  selected (shown by .preset-tile styles). The curve is scaled so overshoot
//  always fits; far-out handles run off the edge, as they do on a small canvas.
// ─────────────────────────────────────────────

const W = 94;
const H = 62;
const UNIT = 38;  // largest size of the 0–1 box
const PAD_Y = 11; // keeps the end points clear of the edges

const PresetCanvas: React.FC<{ cp1: BezierCP; cp2: BezierCP }> = React.memo(({ cp1, cp2 }) => {
  const { minY, maxY } = getCurveYBounds(cp1, cp2);
  const unit = Math.min(UNIT, (H - 2 * PAD_Y) / (maxY - minY));
  const left = (W - unit) / 2;
  const base = H / 2 + ((maxY + minY) / 2) * unit;
  const x = (v: number) => +(left + v * unit).toFixed(2);
  const y = (v: number) => +(base - v * unit).toFixed(2);

  return (
    <svg className="preset-canvas" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path
        className="preset-canvas__guide"
        d={`M ${x(0)} ${y(0)} L ${x(cp1.X)} ${y(cp1.Y)} M ${x(1)} ${y(1)} L ${x(cp2.X)} ${y(cp2.Y)}`}
      />
      <path
        className="preset-canvas__curve"
        d={`M ${x(0)} ${y(0)} C ${x(cp1.X)} ${y(cp1.Y)} ${x(cp2.X)} ${y(cp2.Y)} ${x(1)} ${y(1)}`}
      />
      <circle className="preset-canvas__end" cx={x(0)} cy={y(0)} r={3} />
      <circle className="preset-canvas__end" cx={x(1)} cy={y(1)} r={3} />
      <circle className="preset-canvas__handle" cx={x(cp1.X)} cy={y(cp1.Y)} r={3.2} />
      <circle className="preset-canvas__handle" cx={x(cp2.X)} cy={y(cp2.Y)} r={3.2} />
    </svg>
  );
});
PresetCanvas.displayName = 'PresetCanvas';

export default PresetCanvas;
