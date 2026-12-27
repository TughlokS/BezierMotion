import { clamp } from '../utils';
import type { Easing, Field, Values } from './types';

// ─────────────────────────────────────────────
//  Bounce – something dropped on the finish line. It falls, hits the end and
//  hops back a few times, each hop the same fraction of the one before.
//  Falling is a parabola, so with one gravity for all hops, a hop of height h
//  takes √h times as long as a drop from the full height.
// ─────────────────────────────────────────────

const fields: Field[] = [
  { label: 'Bounces', min: 1, max: 6, decimals: 0, unit: '', handle: null, stepper: true },
  { label: 'Height', min: 5, max: 80, decimals: 0, unit: '%', handle: 0 },
];

const clampValues = ([bounces, height]: Values) => [
  Math.round(clamp(bounces, fields[0].min, fields[0].max)),
  clamp(height, fields[1].min, fields[1].max),
];

interface Hop {
  /** Time of its top, and time from there to the finish line */
  top: number;
  half: number;
  height: number;
}

/** The first fall, as the second half of a hop of height 1, then every hop. */
function hops([bounces, height]: Values): Hop[] {
  const h = height / 100;
  let total = 1;
  for (let i = 1; i <= bounces; i++) total += 2 * h ** (i / 2);
  const fall = 1 / total;
  const list: Hop[] = [{ top: 0, half: fall, height: 1 }];
  for (let i = 1; i <= bounces; i++) {
    const last = list[i - 1];
    const half = fall * h ** (i / 2);
    list.push({ top: last.top + last.half + half, half, height: h ** i });
  }
  return list;
}

const tops = (values: Values) => hops(values).slice(1).map(({ top, height }) => ({ x: top, y: 1 - height }));

export const bounce: Easing = {
  type: 'bounce',
  label: 'Bounce',
  summary: 'Lands on the end and bounces back.',
  fields,
  initial: { values: [3, 30], duration: 1, presetId: 'bounce-ball-drop' },
  snaps: false,
  tile: { segments: 7, stretch: 1.7 },
  clamp: clampValues,
  solve: (values) => {
    const list = hops(values);
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      const hop = list.find((h) => x < h.top + h.half);
      if (!hop) return 1;
      return 1 - hop.height * (1 - ((x - hop.top) / hop.half) ** 2);
    };
  },
  bounds: () => ({ min: 0, max: 1 }),
  trace: (values, segments) => {
    const list = hops(values);
    const out = new Float64Array(2 + segments * 6);
    const each = Math.floor(segments / list.length);
    let o = 2;
    list.forEach(({ top, half, height }, n) => {
      const count = n ? each : segments - each * (list.length - 1);
      const from = n ? top - half : 0;
      const step = (top + half - from) / count;
      const at = (x: number) => 1 - height * (1 - ((x - top) / half) ** 2);
      const slope = (x: number) => (2 * height * (x - top)) / (half * half);
      for (let i = 0; i < count; i++, o += 6) {
        const x0 = from + i * step;
        const x1 = x0 + step;
        const third = step / 3;
        out.set([x0 + third, at(x0) + slope(x0) * third, x1 - third, at(x1) - slope(x1) * third, x1, at(x1)], o);
      }
    });
    return out;
  },
  handles: (values) => tops(values).slice(0, 1),
  handleLabel: () => 'First bounce: up or down for its height',
  anchors: (values) => [{ x: tops(values)[0].x, y: 1 }],
  drag: ([bounces], _, to) => clampValues([bounces, (1 - to.y) * 100]),
  marks: (values) => tops(values).slice(1),
};

/** The moments it touches the finish line: corners an export must not round off. */
export const bounceContacts = (values: Values) => hops(values).map(({ top, half }) => top + half);
