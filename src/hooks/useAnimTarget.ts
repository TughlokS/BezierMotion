import { useCallback } from 'react';
import { registerAnimTarget } from '../utils/animTargets';
import type { AnimTargetKind } from '../utils/animTargets';

/**
 * Callback ref that registers an element with the animation engine for
 * as long as it is mounted (React 19 runs the returned cleanup on unmount).
 */
export function useAnimTarget<T extends HTMLElement | SVGElement>(kind: AnimTargetKind) {
  return useCallback(
    (el: T | null) => {
      if (!el) return undefined;
      return registerAnimTarget(kind, el);
    },
    [kind],
  );
}
