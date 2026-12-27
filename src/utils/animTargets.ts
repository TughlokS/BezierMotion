// ─────────────────────────────────────────────
//  animTargets – where the preview animation writes each frame.
//
//  The animation engine used to set CSS custom properties on :root every
//  frame. Custom properties inherit, so that forced a style recalculation
//  of the entire page 60 times a second – the single biggest idle cost on
//  low-end devices.
//
//  Instead, preview elements register themselves here and the engine
//  writes compositor-friendly values (transform / opacity) straight onto
//  just those elements. Writes are skipped when a value hasn't changed.
// ─────────────────────────────────────────────

export type AnimTargetKind = 'translate' | 'scale' | 'opacity' | 'progress';

type Target = HTMLElement | SVGElement;

const targets: Record<AnimTargetKind, Set<Target>> = {
  translate: new Set(),
  scale: new Set(),
  opacity: new Set(),
  progress: new Set(),
};

// Last values written – lets late-registering elements start in sync and
// lets the engine skip redundant writes (e.g. during the loop pauses).
const current = { main: 0, linear: 0, eased: 0 };

function apply(kind: AnimTargetKind, el: Target): void {
  const style = el.style;
  switch (kind) {
    case 'translate':
      // The rail's width equals the travel distance, so % = progress.
      style.transform = `translate3d(${current.main * 100}%, 0, 0)`;
      break;
    case 'scale':
      // Far overshoot would turn it inside out
      style.transform = `scale(${Math.max(0, 1 - current.main * 0.8)})`;
      break;
    case 'opacity':
      style.opacity = String(Math.min(1, Math.max(0, 1 - current.main)));
      break;
    case 'progress':
      style.setProperty('--anim-progress-x', String(current.linear));
      style.setProperty('--anim-progress-y', String(current.eased));
      break;
  }
}

/** Register an element; returns an unregister function. */
export function registerAnimTarget(kind: AnimTargetKind, el: Target): () => void {
  targets[kind].add(el);
  apply(kind, el);
  return () => {
    targets[kind].delete(el);
  };
}

/**
 * Called by the animation engine once per frame.
 * `main` drives the panels, `linear`/`eased` drive the dot on the curve.
 */
export function writeAnimFrame(main: number, linear: number, eased: number): void {
  const mainChanged = main !== current.main;
  const dotChanged = linear !== current.linear || eased !== current.eased;
  if (!mainChanged && !dotChanged) return;

  current.main = main;
  current.linear = linear;
  current.eased = eased;

  if (mainChanged) {
    targets.translate.forEach((el) => apply('translate', el));
    targets.scale.forEach((el) => apply('scale', el));
    targets.opacity.forEach((el) => apply('opacity', el));
  }
  if (dotChanged) {
    targets.progress.forEach((el) => apply('progress', el));
  }
}
