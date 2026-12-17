import { useEffect, useRef } from 'react';
import { createBezierSolver } from '../utils/bezierSolver';
import type { EasingFn } from '../utils/bezierSolver';
import { writeAnimFrame } from '../utils/animTargets';

// ─────────────────────────────────────────────
//  useAnimationEngine — zero React re-renders, minimal DOM work.
//
//  One requestAnimationFrame loop drives every preview. Each frame it
//  evaluates the easing once (with a solver cached per curve) and hands
//  the result to writeAnimFrame(), which updates only the registered
//  preview elements – and only when a value actually changed, so the
//  pauses between passes cost almost nothing.
//
//  Cycle (pingpong): forward → pause → backward → pause → repeat
//  Cycle (restart):  forward → pause → jump to start → pause → repeat
// ─────────────────────────────────────────────

type Phase = 0 | 1 | 2 | 3; // 0=forward, 1=pause at end, 2=backward, 3=pause at start

export function useAnimationEngine(
  curveValues: [number, number, number, number],
  duration: number,
  loopMode: 'pingpong' | 'restart' = 'pingpong',
  loopPause = 0.5,
): void {
  const curveRef = useRef(curveValues);
  const loopModeRef = useRef(loopMode);
  const loopPauseRef = useRef(loopPause);

  // Mirror the latest props into refs after each commit; the loop reads them.
  useEffect(() => {
    curveRef.current = curveValues;
    loopModeRef.current = loopMode;
    loopPauseRef.current = loopPause;
  }, [curveValues, loopMode, loopPause]);

  useEffect(() => {
    let raf = 0;
    let phaseStart = -1;
    let phase: Phase = 0;

    // Solver cache – rebuilt only when the curve changes.
    let solver: EasingFn = (x) => x;
    let k1 = NaN, k2 = NaN, k3 = NaN, k4 = NaN;

    const tick = (now: number) => {
      if (phaseStart < 0) phaseStart = now;
      const elapsed = (now - phaseStart) / 1000;

      const [x1, y1, x2, y2] = curveRef.current;
      if (x1 !== k1 || y1 !== k2 || x2 !== k3 || y2 !== k4) {
        k1 = x1; k2 = y1; k3 = x2; k4 = y2;
        solver = createBezierSolver(x1, y1, x2, y2);
      }

      switch (phase) {
        case 0: { // forward
          const p = Math.min(elapsed / duration, 1);
          const eased = solver(p);
          writeAnimFrame(eased, p, eased);
          if (p >= 1) { phase = 1; phaseStart = now; }
          break;
        }
        case 1: { // pause at end
          writeAnimFrame(1, 1, 1);
          if (elapsed >= loopPauseRef.current) {
            // restart mode skips the backward pass and jumps straight to the start
            phase = loopModeRef.current === 'restart' ? 3 : 2;
            phaseStart = now;
          }
          break;
        }
        case 2: { // backward
          const p = Math.min(elapsed / duration, 1);
          const eased = solver(p);
          writeAnimFrame(1 - eased, p, eased);
          if (p >= 1) { phase = 3; phaseStart = now; }
          break;
        }
        case 3: { // pause at start
          writeAnimFrame(0, 0, 0);
          if (elapsed >= loopPauseRef.current) { phase = 0; phaseStart = now; }
          break;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration]); // restart the cycle when the duration changes; curve is read via ref
}
