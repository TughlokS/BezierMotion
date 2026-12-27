import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { springStep } from '../utils/spring';
import type { SpringConfig } from '../utils/spring';

const REST = 2e-4; // canvas units: less than a tenth of a pixel

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Glides a list of numbers to new targets, all on the same spring, without
 * React rendering in between: every frame goes to `draw`. New targets can be
 * set at any time; the motion carries on from where it is.
 */
export function useGlide(draw: (values: Float64Array, moving: boolean) => void) {
  const latestDraw = useRef(draw);
  useLayoutEffect(() => { latestDraw.current = draw; });

  const state = useRef<{ values: Float64Array; velocity: Float64Array; target: Float64Array; raf: number }>({
    values: new Float64Array(0),
    velocity: new Float64Array(0),
    target: new Float64Array(0),
    raf: 0,
  });

  /** `spring: null` jumps straight there. So does the first call. */
  const glideTo = useCallback((target: Float64Array, spring: SpringConfig | null) => {
    const s = state.current;
    cancelAnimationFrame(s.raf);
    s.target = target;

    if (!spring || reducedMotion.matches || s.values.length !== target.length) {
      s.values = Float64Array.from(target);
      s.velocity = new Float64Array(target.length);
      latestDraw.current(s.values, false);
      return;
    }

    let last = performance.now();
    const frame = (now: number) => {
      const { xx, xv, vx, vv } = springStep(spring, Math.min(Math.max((now - last) / 1000, 0), 0.1));
      last = now;
      const { values, velocity } = s;
      let moving = false;
      for (let i = 0; i < target.length; i++) {
        const x = values[i] - target[i];
        const v = velocity[i];
        const nextX = xx * x + xv * v;
        const nextV = vx * x + vv * v;
        values[i] = target[i] + nextX;
        velocity[i] = nextV;
        if (nextX > REST || nextX < -REST || nextV > REST * 20 || nextV < -REST * 20) moving = true;
      }
      if (!moving) {
        values.set(target);
        velocity.fill(0);
      }
      latestDraw.current(values, moving);
      if (moving) s.raf = requestAnimationFrame(frame);
    };
    s.raf = requestAnimationFrame(frame);
  }, []);

  /** Draw the current values again, e.g. at another scale. */
  const redraw = useCallback(() => {
    const { values, target } = state.current;
    if (values.length) latestDraw.current(values, values.some((v, i) => v !== target[i]));
  }, []);

  useEffect(() => () => cancelAnimationFrame(state.current.raf), []);

  return { glideTo, redraw };
}
