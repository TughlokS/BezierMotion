// ─────────────────────────────────────────────
//  spring – dependency-free spring physics.
//
//  springStep() describes how a damped spring moves in `dt` seconds,
//  using the exact analytic solution, so it is stable for any frame
//  time (a dropped frame on a slow phone can't make it explode, unlike
//  Euler integration with a stiff spring).
//
//  tween() animates a 0 → 1 progress value along a critically damped
//  curve – the "no bounce, ~0.6s" feel used for view resets.
// ─────────────────────────────────────────────

export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
}

/** Smooth, no-overshoot settle (~0.6s) – used for preset changes. */
export const SOFT_SPRING: SpringConfig = { stiffness: 144, damping: 24, mass: 1 };

/** Very fast, slightly over-damped "click" – used while snapping to the grid. */
export const SNAP_SPRING: SpringConfig = { stiffness: 1200, damping: 40, mass: 0.3 };

export interface SpringStep {
  xx: number;
  xv: number;
  vx: number;
  vv: number;
}

/**
 * What `dt` seconds do to a spring. With x as the distance to the target:
 *   next x = xx · x + xv · v
 *   next v = vx · x + vv · v
 * The step doesn't depend on x or v, so one result moves any number of values.
 */
export function springStep({ stiffness, damping, mass }: SpringConfig, dt: number): SpringStep {
  const decay = damping / (2 * mass);
  const w2 = stiffness / mass;
  const d = decay * decay - w2; // < 0 swings, 0 is critical, > 0 creeps
  const r = Math.sqrt(Math.abs(d));
  let c = 1;
  let s = dt;
  if (d < -1e-6 * w2) {
    c = Math.cos(r * dt);
    s = Math.sin(r * dt) / r;
  } else if (d > 1e-6 * w2) {
    c = Math.cosh(r * dt);
    s = Math.sinh(r * dt) / r;
  }
  const e = Math.exp(-decay * dt);
  return { xx: e * (c + decay * s), xv: e * s, vx: -e * w2 * s, vv: e * (c - decay * s) };
}

export interface TweenHandle {
  stop: () => void;
}

/**
 * Animate progress 0 → 1 with a critically damped curve (no overshoot).
 * `omega` controls speed: 12 ≈ visually done in 0.6s.
 */
export function tween(
  onUpdate: (progress: number) => void,
  onComplete?: () => void,
  omega = 12,
): TweenHandle {
  let raf = 0;
  let start = -1;
  let stopped = false;

  const frame = (now: number) => {
    if (stopped) return;
    if (start < 0) start = now;
    const t = (now - start) / 1000;
    const remaining = (1 + omega * t) * Math.exp(-omega * t);
    if (remaining < 0.001) {
      onUpdate(1);
      onComplete?.();
      return;
    }
    onUpdate(1 - remaining);
    raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);
  return {
    stop: () => {
      stopped = true;
      cancelAnimationFrame(raf);
    },
  };
}
