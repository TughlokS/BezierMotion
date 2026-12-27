import React from 'react';
import { EASINGS } from '../../easing';
import type { EasingType, Values } from '../../easing';

// ─────────────────────────────────────────────
//  PresetCanvas – an easing drawn as a small piece of the editor: the line
//  with its two end points, plus the handles while the card is hovered or
//  selected (shown by .preset-tile styles). The line is scaled so overshoot
//  always fits; far-out handles run off the edge, as they do on a small canvas.
// ─────────────────────────────────────────────

const W = 94;
const H = 62;
const UNIT = 38;  // largest size of the 0–1 box
const PAD_X = 14; // keep the end points clear of the edges
const PAD_Y = 11;

const PresetCanvas: React.FC<{ type: EasingType; values: Values }> = React.memo(({ type, values }) => {
  const easing = EASINGS[type];
  const { min, max } = easing.bounds(values);
  const unit = Math.min(UNIT, (H - 2 * PAD_Y) / (max - min));
  const unitX = Math.min(unit * easing.tile.stretch, W - 2 * PAD_X);
  const left = (W - unitX) / 2;
  const base = H / 2 + ((max + min) / 2) * unit;
  const x = (v: number) => +(left + v * unitX).toFixed(2);
  const y = (v: number) => +(base - v * unit).toFixed(2);

  const points = Array.from(easing.trace(values, easing.tile.segments), (v, i) => (i % 2 ? y(v) : x(v)));
  const handles = easing.handles(values);
  const guides = easing.anchors(values).map((a, i) => `M${x(a.x)} ${y(a.y)}L${x(handles[i].x)} ${y(handles[i].y)}`);

  return (
    <svg className="preset-canvas" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path className="preset-canvas__guide" d={guides.join('')} />
      <path className="preset-canvas__curve" d={`M${points.slice(0, 2).join(' ')}C${points.slice(2).join(' ')}`} />
      <circle className="preset-canvas__end" cx={x(0)} cy={y(0)} r={3} />
      <circle className="preset-canvas__end" cx={x(1)} cy={y(1)} r={3} />
      {handles.map((h, i) => <circle key={i} className="preset-canvas__handle" cx={x(h.x)} cy={y(h.y)} r={3.2} />)}
    </svg>
  );
});
PresetCanvas.displayName = 'PresetCanvas';

export default PresetCanvas;
