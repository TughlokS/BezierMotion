import { clamp } from '../utils';
import type { Easing, Field, Values } from './types';

// ─────────────────────────────────────────────
//  Spring – a damped spring, described by its first peak:
//    • bounciness: how far the peak goes past the end (30% → progress 1.3)
//    • speed: how early the peak comes
//  Everything else follows. Peaks come at equal steps, and each one is as
//  much smaller than the last as the first is smaller than the whole move.
//
//  A spring never quite stops, so the peak has to come early enough for the
//  rest to be invisible at the end. Bouncier springs therefore are quicker.
// ─────────────────────────────────────────────

const FASTEST_PEAK = 0.06; // time of the first peak at 100% speed
const SLOWEST_PEAK = 0.6;  // …and at 0%
const SETTLE = 4;          // e⁻⁴ ≈ 2% of the movement may be left at the end
const FADE = 10;           // power of the fade that takes care of that 2%

const fields: Field[] = [
  { label: 'Bounciness', min: 1, max: 70, decimals: 0, unit: '%', handle: 0 },
  { label: 'Speed', min: 0, max: 100, decimals: 0, unit: '%', handle: 0 },
];

const peakTime = (speed: number) => SLOWEST_PEAK - (speed / 100) * (SLOWEST_PEAK - FASTEST_PEAK);
const speedOf = (peak: number) => ((SLOWEST_PEAK - peak) / (SLOWEST_PEAK - FASTEST_PEAK)) * 100;

function clampValues([b, s]: Values, edited = 0) {
  let bounciness = clamp(b, fields[0].min, fields[0].max);
  let speed = clamp(s, fields[1].min, fields[1].max);
  if (edited === 1) bounciness = Math.min(bounciness, 100 * Math.exp(-SETTLE * peakTime(speed)));
  else speed = Math.max(speed, speedOf(-Math.log(bounciness / 100) / SETTLE));
  return [bounciness, speed];
}

/** Decay and frequency, with the whole animation lasting 1. */
function motion([bounciness, speed]: Values) {
  const overshoot = bounciness / 100;
  const peak = peakTime(speed);
  return { overshoot, peak, decay: -Math.log(overshoot) / peak, frequency: Math.PI / peak };
}

function position(values: Values) {
  const { decay: d, frequency: w } = motion(values);
  return {
    at: (x: number) => 1 - Math.exp(-d * x) * (Math.cos(w * x) + (d / w) * Math.sin(w * x)) * (1 - x ** FADE),
    slope: (x: number) => {
      const e = Math.exp(-d * x);
      const sin = Math.sin(w * x);
      const left = e * (Math.cos(w * x) + (d / w) * sin);
      const change = -e * ((w * w + d * d) / w) * sin; // of `left`
      return FADE * x ** (FADE - 1) * left - change * (1 - x ** FADE);
    },
  };
}

/** The peaks and dips after the first peak, as long as they are big enough to see. */
function laterTurns(values: Values) {
  const { overshoot, peak } = motion(values);
  const { at } = position(values);
  const points = [];
  for (let n = 2; n * peak < 0.97 && overshoot ** n > 0.012; n++) points.push({ x: n * peak, y: at(n * peak) });
  return points;
}

const handle = (values: Values) => {
  const { overshoot, peak } = motion(values);
  return { x: peak, y: 1 + overshoot };
};

export const spring: Easing = {
  type: 'spring',
  label: 'Spring',
  summary: 'Swings past the end, then settles.',
  fields,
  initial: { values: [12, 75], duration: 1, presetId: 'spring-snappy' },
  snaps: false,
  tile: { segments: 30, stretch: 1.7 },
  clamp: clampValues,
  solve: (values) => {
    const { at } = position(values);
    return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : at(x));
  },
  bounds: ([bounciness]) => ({ min: 0, max: 1 + bounciness / 100 }),
  trace: (values, segments) => {
    const { at, slope } = position(values);
    const out = new Float64Array(2 + segments * 6);
    let x0 = 0;
    for (let i = 1; i <= segments; i++) {
      const x1 = (i / segments) ** 1.5; // shorter steps at the start, where the big swings are
      const third = (x1 - x0) / 3;
      out.set([x0 + third, at(x0) + slope(x0) * third, x1 - third, at(x1) - slope(x1) * third, x1, at(x1)], i * 6 - 4);
      x0 = x1;
    }
    return out;
  },
  handles: (values) => [handle(values)],
  handleLabel: () => 'First peak: up for bounciness, left for speed',
  anchors: (values) => [{ x: handle(values).x, y: 1 }],
  drag: (_, __, to) => clampValues([(to.y - 1) * 100, speedOf(to.x)]),
  marks: laterTurns,
};

/** The same spring in the physical units that animation libraries use (mass 1). */
export function springPhysics(values: Values, duration: number) {
  const { decay, frequency } = motion(values);
  const d = decay / duration;
  const w = frequency / duration;
  const stiffness = w * w + d * d;
  return { stiffness, damping: 2 * d, mass: 1, dampingRatio: d / Math.sqrt(stiffness) };
}
