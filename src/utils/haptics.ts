// ─────────────────────────────────────────────
//  haptics – tiny, optional tactile feedback on touch devices.
//
//  Uses the Vibration API where it exists (Android Chrome / Firefox).
//  iOS Safari has no web haptics, so this is a silent no-op there.
//  Only fires for coarse pointers so desktop users never feel it.
// ─────────────────────────────────────────────

const coarseQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)')
    : null;

export function haptic(pattern: number | number[] = 8): void {
  if (!coarseQuery?.matches) return;
  const nav = navigator as Navigator & { vibrate?: (p: number | number[]) => boolean };
  if (typeof nav.vibrate !== 'function') return;
  try {
    nav.vibrate(pattern);
  } catch {
    // Some browsers throw when called without a recent user gesture.
  }
}
