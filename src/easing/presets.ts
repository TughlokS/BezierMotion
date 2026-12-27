import { EASINGS } from './index';
import type { EasingType, Values } from './types';

export interface Preset {
  id: string;
  title: string;
  type: EasingType;
  values: Values;
  /** Built in: can't be deleted */
  isLocked: boolean;
}

const slug = (title: string) => title.toLowerCase().replace(/ /g, '-');

/** Built-in presets, from "title: values". Curve ids carry no prefix: they are older than the other types. */
const builtIn = (type: EasingType, list: Record<string, number[]>): Preset[] =>
  Object.entries(list).map(([title, values]) => ({
    id: type === 'curve' ? slug(title) : `${type}-${slug(title)}`,
    title,
    type,
    values,
    isLocked: true,
  }));

// Names say what the motion does. Curves are kept in pairs, because the wide
// panel has two columns: "In" on the left, its "Out" on the right.
// Cubic, Expo and Circ use the values from easings.net.
export const BUILT_IN_PRESETS: readonly Preset[] = [
  ...builtIn('curve', {
    'Linear': [0, 0, 1, 1],
    'Ease': [0.25, 0.1, 0.25, 1],
    'Ease-In': [0.42, 0, 1, 1],
    'Ease-Out': [0, 0, 0.58, 1],
    'Ease-In-Out': [0.42, 0, 0.58, 1],
    'Slow-Middle': [0, 0.6, 1, 0.4],
    'Cubic-In': [0.32, 0, 0.67, 0],
    'Cubic-Out': [0.33, 1, 0.68, 1],
    'Cubic-In-Out': [0.65, 0, 0.35, 1],
    'Material': [0.2, 0, 0, 1],
    'Expo-In': [0.7, 0, 0.84, 0],
    'Expo-Out': [0.16, 1, 0.3, 1],
    'Expo-In-Out': [0.87, 0, 0.13, 1],
    'Drawer': [0.32, 0.72, 0, 1],
    'Circ-In': [0.55, 0, 1, 0.45],
    'Circ-Out': [0, 0.55, 0.45, 1],
    'Sharp-In': [1, 0, 1, 0],
    'Sharp-Out': [0, 1, 0, 1],
    'Sharp-In-Out': [1, 0, 0, 1],
    'Rewind': [1, 2, 0, -1],
    'Back-In': [0.5, -0.5, 1, 1],
    'Back-Out': [0, 0, 0.5, 1.5],
    'Back-In-Out': [0.5, -0.5, 0.5, 1.5],
    'Rebound': [0.5, 2.2, 0, 0],
  }),
  ...builtIn('spring', {
    'Smooth': [2, 55],
    'Gentle': [8, 35],
    'Snappy': [12, 75],
    'Stiff': [25, 92],
    'Wobbly': [45, 82],
    'Jelly': [62, 90],
  }),
  ...builtIn('bounce', {
    'Ball Drop': [3, 30],
    'Soft Landing': [1, 12],
    'Double Hop': [2, 45],
    'Rubber': [5, 65],
  }),
];

/** Built-in curves that were renamed: old id → new id, for saved sessions. */
export const RENAMED_PRESETS: Record<string, string> = {
  'elastic-in': 'back-in',
  'elastic-out': 'back-out',
  'elastic-in-out': 'back-in-out',
  anticipate: 'sharp-in-out',
  overshoot: 'sharp-out',
  glitch: 'rewind',
  bounce: 'rebound',
};

export const presetMatches = (preset: Preset, type: EasingType, values: Values) =>
  preset.type === type && preset.values.every((v, i) => Math.abs(v - values[i]) < 1e-4);

/** Values read back from storage, or null when they can't be used. */
export function readValues(type: EasingType, stored: unknown): Values | null {
  const { fields, clamp } = EASINGS[type];
  const usable = Array.isArray(stored) && stored.length === fields.length && stored.every(Number.isFinite);
  return usable ? clamp(stored) : null;
}
