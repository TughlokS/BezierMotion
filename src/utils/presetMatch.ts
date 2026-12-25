import type { CurveValues, Preset } from '../context/PlaygroundContext';

/** True when a preset holds exactly these four curve values. */
export const presetMatches = (p: Preset, v: CurveValues): boolean =>
  Math.abs(p.bezierValue.cp1.X - v[0]) < 1e-4 &&
  Math.abs(p.bezierValue.cp1.Y - v[1]) < 1e-4 &&
  Math.abs(p.bezierValue.cp2.X - v[2]) < 1e-4 &&
  Math.abs(p.bezierValue.cp2.Y - v[3]) < 1e-4;
