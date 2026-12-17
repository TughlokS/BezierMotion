import type { CopyFormat } from '../types/settings';
import type { Preset } from '../context/PlaygroundContext';

/** Rounds each value to `precision` decimals, stripping trailing zeros via unary plus. */
export const formatCoords = (values: number[], precision = 2): string[] =>
  values.map(v => (+v.toFixed(precision)).toString());

/** A preset's four values as a short, human-readable list: "0.42, 0, 0.58, 1". */
export const presetValueString = (p: Preset): string => {
  const { cp1, cp2 } = p.bezierValue;
  return formatCoords([cp1.X, cp1.Y, cp2.X, cp2.Y]).join(', ');
};

/**
 * Transforms raw bezier coordinate matrices into formatted data strings.
 * Enforces safety parameters to prevent mathematical clipping in zero-space layouts.
 */
export const formatBezier = (
  values: [number, number, number, number],
  format: CopyFormat,
  noSpaces: boolean,
  customFields?: { prefix: string; d1: string; d2: string; d3: string; suffix: string },
  precision = 2
): string => {
  const coords = formatCoords(values, precision);
  
  // Strict Guard: Force spaces if format is explicitly set to space-delimited
  const effectiveNoSpaces = format === 'space' ? false : noSpaces;
  const spacer = effectiveNoSpaces ? '' : ' ';
  
  switch (format) {
    case 'css':
      return `cubic-bezier(${coords.join(`,${spacer}`)})`;
    case 'plaintext':
      return coords.join(`,${spacer}`);
    case 'float':
      return coords.map(v => `${v}f`).join(`,${spacer}`);
    case 'space':
      return coords.join(' ');
    case 'array':
      return `[${coords.join(`,${spacer}`)}]`;
    case 'custom':
      if (customFields) {
        return `${customFields.prefix}${coords[0]}${customFields.d1}${coords[1]}${customFields.d2}${coords[2]}${customFields.d3}${coords[3]}${customFields.suffix}`;
      }
      return `cubic-bezier(${coords.join(`,${spacer}`)})`;
    default:
      return `cubic-bezier(${coords.join(`,${spacer}`)})`;
  }
};
