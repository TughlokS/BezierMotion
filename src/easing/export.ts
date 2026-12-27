import { bounceContacts } from './bounce';
import { EASINGS } from './index';
import { springPhysics } from './spring';
import type { EasingType, Values } from './types';

// ─────────────────────────────────────────────
//  What the Copy button writes: a list of formats per easing type, plus a
//  custom template whose {tokens} are filled in.
// ─────────────────────────────────────────────

export interface ExportInput {
  values: Values;
  /** Seconds */
  duration: number;
  /** Decimal places */
  precision: number;
  noSpaces: boolean;
}

export interface CopyFormat {
  id: string;
  label: string;
  /** Has optional spaces after its commas */
  spacing?: boolean;
  write: (input: ExportInput) => string;
}

export const CUSTOM_FORMAT = 'custom';

const round = (n: number, precision: number) => String(+n.toFixed(precision));
const list = (items: string[], noSpaces: boolean) => items.join(noSpaces ? ',' : ', ');
const numbers = ({ values, precision }: ExportInput) => values.map((v) => round(v, precision));

// ── CSS linear() ─────────────────────────────

const SAMPLES = 400;
const TOLERANCE = 0.004;       // largest error, as a share of the movement
const LINEAR_MIN_DECIMALS = 3; // with fewer, a spring settles in visible steps

/** Ramer–Douglas–Peucker: keep only the points a straight line can't replace. */
function simplify(points: [number, number][], from: number, to: number, keep: [number, number][]) {
  const [x0, y0] = points[from];
  const [x1, y1] = points[to];
  let worst = TOLERANCE;
  let split = 0;
  for (let i = from + 1; i < to; i++) {
    const [x, y] = points[i];
    const error = Math.abs(y - (y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)));
    if (error > worst) {
      worst = error;
      split = i;
    }
  }
  if (split) {
    simplify(points, from, split, keep);
    simplify(points, split, to, keep);
  } else {
    keep.push(points[to]);
  }
}

/** The easing as CSS linear(): the few straight pieces that follow it closely. */
function linear(type: EasingType, { values, precision, noSpaces }: ExportInput): string {
  const solve = EASINGS[type].solve(values);
  const times = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  if (type === 'bounce') times.push(...bounceContacts(values).slice(0, -1));
  const points = [...new Set(times)].sort((a, b) => a - b).map((x): [number, number] => [x, solve(x)]);
  const kept: [number, number][] = [];
  simplify(points, 0, points.length - 1, kept);

  const decimals = Math.max(precision, LINEAR_MIN_DECIMALS);
  const stops = kept.slice(0, -1).map(([x, y]) => `${round(y, decimals)} ${round(x * 100, 2)}%`);
  return `linear(${list(['0', ...stops, '1'], noSpaces)})`;
}

// ── Backup for browsers without linear() ─────

/** A curve that peaks at the same moment as the spring, by the same amount. */
function springAsCurve([bounciness]: Values, peak: number): number[] {
  // For y2 = 1 the overshoot is 4k³ / (1 + 3k)², where k = y1 − 1. Solve for k.
  let k = 0.5;
  for (let i = 0; i < 30; i++) k = Math.cbrt(((bounciness / 100) * (1 + 3 * k) ** 2) / 4);
  const t = (1 + k) / (1 + 3 * k); // where on the curve that peak is
  const x = Math.min(1, Math.max(0, (peak - t ** 3) / (3 * t * (1 - t))));
  return [x, 1 + k, x, 1];
}

const LANDING = [0.33, 1, 0.68, 1]; // no curve can bounce: just arrive softly

function withBackup(type: EasingType, input: ExportInput): string {
  const { values, precision, noSpaces } = input;
  const backup = type === 'spring' ? springAsCurve(values, EASINGS.spring.handles(values)[0].x) : LANDING;
  const curve = list(backup.map((v) => round(v, precision)), noSpaces);
  return `transition-timing-function: cubic-bezier(${curve});\ntransition-timing-function: ${linear(type, input)};`;
}

// ── Formats ──────────────────────────────────

const linearFormats = (type: EasingType): CopyFormat[] => [
  { id: 'css', label: 'CSS', spacing: true, write: (i) => linear(type, i) },
  { id: 'css-backup', label: 'CSS with backup', spacing: true, write: (i) => withBackup(type, i) },
];

/** The first format of each type is its default. */
export const COPY_FORMATS: Record<EasingType, readonly CopyFormat[]> = {
  curve: [
    { id: 'css', label: 'CSS', spacing: true, write: (i) => `cubic-bezier(${list(numbers(i), i.noSpaces)})` },
    { id: 'plaintext', label: 'Plaintext', spacing: true, write: (i) => list(numbers(i), i.noSpaces) },
    { id: 'float', label: 'Float', spacing: true, write: (i) => list(numbers(i).map((n) => `${n}f`), i.noSpaces) },
    { id: 'space', label: 'Space-separated', write: (i) => numbers(i).join(' ') },
    { id: 'array', label: 'Array', spacing: true, write: (i) => `[${list(numbers(i), i.noSpaces)}]` },
  ],
  spring: [
    ...linearFormats('spring'),
    {
      id: 'motion',
      label: 'Motion',
      write: ({ values, duration, precision }) => {
        const { stiffness, damping } = springPhysics(values, duration);
        return `{ type: "spring", stiffness: ${round(stiffness, precision)}, damping: ${round(damping, precision)}, mass: 1 }`;
      },
    },
    {
      id: 'swiftui',
      label: 'SwiftUI',
      write: ({ values, duration, precision }) => {
        const { stiffness, dampingRatio } = springPhysics(values, duration);
        const period = (2 * Math.PI) / Math.sqrt(stiffness);
        return `.spring(duration: ${round(period, precision)}, bounce: ${round(1 - dampingRatio, precision)})`;
      },
    },
  ],
  bounce: linearFormats('bounce'),
};

// ── Custom template ──────────────────────────

type Token = (input: ExportInput) => string;

const field = (index: number): Token => ({ values, precision }) => round(values[index], precision);
const duration: Token = (i) => round(i.duration, i.precision);

export const TOKENS: Record<EasingType, Record<string, Token>> = {
  curve: { x1: field(0), y1: field(1), x2: field(2), y2: field(3), duration },
  spring: {
    bounciness: field(0),
    speed: field(1),
    duration,
    stiffness: (i) => round(springPhysics(i.values, i.duration).stiffness, i.precision),
    damping: (i) => round(springPhysics(i.values, i.duration).damping, i.precision),
    mass: () => '1',
    linear: (i) => linear('spring', i),
  },
  bounce: { bounces: field(0), height: field(1), duration, linear: (i) => linear('bounce', i) },
};

export const DEFAULT_TEMPLATES: Record<EasingType, string> = {
  curve: 'cubic-bezier({x1}, {y1}, {x2}, {y2})',
  spring: 'stiffness: {stiffness}, damping: {damping}',
  bounce: '{duration}s {linear}',
};

const fillTemplate = (type: EasingType, template: string, input: ExportInput) =>
  template.replace(/\{(\w+)\}/g, (text, name: string) => (Object.hasOwn(TOKENS[type], name) ? TOKENS[type][name](input) : text));

/** Everything about how to copy, from the settings. */
export interface ExportSettings {
  copyFormats: Record<EasingType, string>;
  templates: Record<EasingType, string>;
  precision: number;
  noSpaces: boolean;
}

export function exportEasing(type: EasingType, values: Values, duration: number, settings: ExportSettings): string {
  const { copyFormats, templates, precision, noSpaces } = settings;
  const input = { values, duration, precision, noSpaces };
  // In a template, spacing is whatever the text says
  if (copyFormats[type] === CUSTOM_FORMAT) return fillTemplate(type, templates[type], { ...input, noSpaces: false });
  const format = COPY_FORMATS[type].find((f) => f.id === copyFormats[type]) ?? COPY_FORMATS[type][0];
  return format.write(input);
}
