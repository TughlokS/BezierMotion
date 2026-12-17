// ─────────────────────────────────────────────
//  spring – dependency-free spring physics.
//
//  stepSpring() advances a damped harmonic oscillator by `dt` seconds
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

/**
 * Advance one spring by `dt` seconds toward `target`.
 * Writes the new position/velocity into `out` ([x, v]) to avoid allocation.
 */
export function stepSpring(
  x: number,
  v: number,
  target: number,
  cfg: SpringConfig,
  dt: number,
  out: Float64Array,
): void {
  const { stiffness: k, damping: c, mass: m } = cfg;
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const x0 = x - target;

  let xt: number;
  let vt: number;

  if (Math.abs(zeta - 1) < 1e-4) {
    // Critically damped
    const e = Math.exp(-w0 * dt);
    const b = v + w0 * x0;
    xt = e * (x0 + b * dt);
    vt = e * (v - w0 * b * dt);
  } else if (zeta < 1) {
    // Under-damped
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const e = Math.exp(-zeta * w0 * dt);
    const cos = Math.cos(wd * dt);
    const sin = Math.sin(wd * dt);
    const b = (v + zeta * w0 * x0) / wd;
    xt = e * (x0 * cos + b * sin);
    vt = e * ((b * wd - zeta * w0 * x0) * cos - (x0 * wd + zeta * w0 * b) * sin);
  } else {
    // Over-damped
    const s = Math.sqrt(zeta * zeta - 1);
    const r1 = -w0 * (zeta - s);
    const r2 = -w0 * (zeta + s);
    const c2 = (v - r1 * x0) / (r2 - r1);
    const c1 = x0 - c2;
    const e1 = Math.exp(r1 * dt);
    const e2 = Math.exp(r2 * dt);
    xt = c1 * e1 + c2 * e2;
    vt = c1 * r1 * e1 + c2 * r2 * e2;
  }

  out[0] = target + xt;
  out[1] = vt;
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
