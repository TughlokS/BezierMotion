// ─────────────────────────────────────────────
//  durationStops – the values the duration slider can land on.
//
//  UI motion lives between 0.1 and 1 s, so a linear 0.1–10 s slider crams
//  every useful value into its first tenth – impossible to hit with a thumb.
//  The slider walks this list instead: fine steps where they matter, coarse
//  ones for long durations. Any other value can still be typed.
// ─────────────────────────────────────────────

export const DURATION_MIN = 0.1;
export const DURATION_MAX = 10;

const range = (from: number, to: number, step: number): number[] =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => +(from + i * step).toFixed(2));

export const DURATION_STOPS: number[] = [
  ...range(0.1, 1, 0.05),
  ...range(1.1, 3, 0.1),
  ...range(3.5, DURATION_MAX, 0.5),
];

/** Index of the stop closest to `seconds` (typed values can fall between stops). */
export function nearestStop(seconds: number): number {
  let best = 0;
  for (let i = 1; i < DURATION_STOPS.length; i++) {
    if (Math.abs(DURATION_STOPS[i] - seconds) < Math.abs(DURATION_STOPS[best] - seconds)) best = i;
  }
  return best;
}

/** "0.5s", "0.35s", "2s" – at most two decimals, no trailing zeros. */
export const formatDuration = (seconds: number): string => `${+seconds.toFixed(2)}s`;
