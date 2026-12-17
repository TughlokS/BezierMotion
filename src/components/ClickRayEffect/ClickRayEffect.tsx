import React, { useEffect } from 'react';
import './ClickRayEffect.css';

// ─────────────────────────────────────────────
//  ClickRayEffect – a little burst of rays at the pointer on every click.
//
//  • Pointer Events (mouse + pen). Skipped for touch: the burst would sit
//    under the finger, so it would only cost work without being seen.
//  • Rays move with the `translate` property and scale/fade with
//    `transform` / `opacity` – all compositor-only, no layout per frame
//    (the old version animated left/top and forced a reflow per ray).
//  • Respects prefers-reduced-motion.
// ─────────────────────────────────────────────

const NUM_RAYS = 4;
const RAY_WIDTH = 8;
const RAY_HEIGHT = 4;
const RAY_SPREAD_ANGLE = 135; // 135 ideal
const RAY_CENTER_ANGLE = 245;
const TRAVEL_DISTANCE = 20;
const INITIAL_DISTANCE = 5;

function calculateRayAngles(numberOfRays: number, centerAngleDeg: number, spreadAngleDeg: number): number[] {
  if (numberOfRays <= 0) return [];
  if (numberOfRays === 1) return [centerAngleDeg];
  const first = centerAngleDeg - spreadAngleDeg / 2;
  const step = spreadAngleDeg / (numberOfRays - 1);
  return Array.from({ length: numberOfRays }, (_, i) => first + i * step);
}

// Directions never change – compute the trig once, not per click
const RAYS = calculateRayAngles(NUM_RAYS, RAY_CENTER_ANGLE, RAY_SPREAD_ANGLE).map((deg) => {
  const rad = (deg * Math.PI) / 180;
  return { deg, cos: Math.cos(rad), sin: Math.sin(rad) };
});

const ClickRayEffect: React.FC = () => {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let recentlyClicked = false;
    let cooldownTimer = 0;
    const live = new Set<HTMLElement>();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !event.isPrimary || recentlyClicked) return;
      recentlyClicked = true;
      cooldownTimer = window.setTimeout(() => { recentlyClicked = false; }, 111);

      const cx = event.clientX - RAY_WIDTH / 2;
      const cy = event.clientY - RAY_HEIGHT / 2;
      const fragment = document.createDocumentFragment();
      const batch: { ray: HTMLElement; x: number; y: number; deg: number }[] = [];

      for (const { deg, cos, sin } of RAYS) {
        const ray = document.createElement('div');
        ray.className = 'ray';
        ray.style.setProperty('translate', `${cx + cos * INITIAL_DISTANCE}px ${cy + sin * INITIAL_DISTANCE}px`);
        ray.style.transform = `rotate(${deg}deg)`;
        // Remove once the first property finishes (all share the same duration)
        ray.addEventListener('transitionend', () => {
          ray.remove();
          live.delete(ray);
        }, { once: true });
        live.add(ray);
        fragment.appendChild(ray);
        batch.push({
          ray,
          x: cx + cos * (INITIAL_DISTANCE + TRAVEL_DISTANCE),
          y: cy + sin * (INITIAL_DISTANCE + TRAVEL_DISTANCE),
          deg,
        });
      }
      document.body.appendChild(fragment); // one DOM insertion for the whole burst

      // Two frames: the start state is painted first, then the transition kicks in
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          for (const { ray, x, y, deg } of batch) {
            ray.style.setProperty('translate', `${x}px ${y}px`);
            ray.style.transform = `rotate(${deg}deg) scale(0)`;
            ray.style.opacity = '0';
          }
        });
      });
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      window.clearTimeout(cooldownTimer);
      live.forEach((ray) => ray.remove());
      live.clear();
    };
  }, []);

  return null; // This component handles DOM manipulation purely; no render required
};

export default ClickRayEffect;
