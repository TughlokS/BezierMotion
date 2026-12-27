import { bounce } from './bounce';
import { curve } from './curve';
import { spring } from './spring';
import type { Easing, EasingType, Field, Values } from './types';

export type { Easing, EasingType, Field, Point, Values } from './types';

export const EASINGS: Record<EasingType, Easing> = { curve, spring, bounce };

/** In the order they are shown everywhere. */
export const EASING_LIST: readonly Easing[] = [curve, spring, bounce];

export const isEasingType = (value: unknown): value is EasingType =>
  typeof value === 'string' && Object.hasOwn(EASINGS, value);

export const formatValue = (field: Field, value: number) => `${+value.toFixed(field.decimals)}${field.unit}`;

/** The values in words: "0.42, 0, 0.58, 1" or "Bounciness 12%, speed 75%". */
export function describeValues(type: EasingType, values: Values): string {
  const { fields } = EASINGS[type];
  if (type === 'curve') return fields.map((f, i) => formatValue(f, values[i])).join(', ');
  return fields.map((f, i) => `${i ? f.label.toLowerCase() : f.label} ${formatValue(f, values[i])}`).join(', ');
}
