import React, { useEffect, useRef } from 'react';
import { useView } from '../../context/PlaygroundContext';
import { computeView } from '../../utils/viewTransform';
import type { Frame } from '../../utils/viewTransform';

// ─────────────────────────────────────────────
//  BackgroundGrid – canvas dot grid with a cursor proximity effect.
//
//  Performance notes (this used to repaint every dot 60×/s forever):
//   • Draws on demand only – when the view, size, theme or mouse changes.
//     An idle screen costs nothing.
//   • All regular dots go into ONE path and ONE fill() call; only the few
//     dots inside the hover radius are drawn separately.
//   • Squared distances (no Math.hypot) in the inner loop.
//   • Backing store follows devicePixelRatio (capped at 2) so dots are
//     crisp on phones without paying for 3× resolution.
//   • The hover ripple only exists for real mice – touch never pays for it.
// ─────────────────────────────────────────────

const DOT_BASE_R     = 1.5;
const EFFECT_RADIUS  = 140; // px – how far the ripple reaches (screen-space, zoom-independent)
const EFFECT_R2      = EFFECT_RADIUS * EFFECT_RADIUS;
const MAX_MULTIPLIER = 2;   // centre dot grows to 2× base size
const MAX_DPR        = 2;
const TAU            = Math.PI * 2;
const FAR            = -1e6;

/** Resolve CSS custom properties from :root, returning resolved color strings. */
function resolveThemeColors() {
  const rootStyles = getComputedStyle(document.documentElement);
  return {
    bg:       rootStyles.getPropertyValue('--color-bg-subtle').trim()    || '#edeff0',
    dot:      rootStyles.getPropertyValue('--color-border-dark').trim()  || '#b0b9ca',
    gridLine: rootStyles.getPropertyValue('--color-grid-line').trim()    || 'rgba(0, 0, 0, 0.05)',
  };
}

interface ViewInput {
  panX: number;
  panY: number;
  zoom: number;
  frame: Frame;
}

const BackgroundGrid: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { panOffsetPx, panOffsetXPx, zoom, frame } = useView();

  const viewRef = useRef<ViewInput>({ panX: panOffsetXPx, panY: panOffsetPx, zoom, frame });
  const requestDrawRef = useRef<() => void>(() => {});

  // Set up the canvas, listeners and the on-demand draw function once.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let mx = FAR;
    let my = FAR;
    let colors = resolveThemeColors();
    // Scratch buffer for dots inside the hover radius: x, y, radius.
    let near = new Float32Array(3 * 1024);

    const draw = () => {
      raf = 0;
      const { panX, panY, zoom: z, frame: f } = viewRef.current;
      const { originX, originY, unitPx, dotPx } = computeView({ frame: f, panX, panY, zoom: z });

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      /* Background fill */
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, w, h);

      /* Axes lines through the anchored control points (P0 and P3) */
      const p3x = originX + unitPx;
      const p3y = originY - unitPx;
      ctx.beginPath();
      ctx.moveTo(0, originY); ctx.lineTo(w, originY);
      ctx.moveTo(originX, 0); ctx.lineTo(originX, h);
      ctx.moveTo(0, p3y);     ctx.lineTo(w, p3y);
      ctx.moveTo(p3x, 0);     ctx.lineTo(p3x, h);
      ctx.strokeStyle = colors.gridLine;
      ctx.lineWidth = 4;
      ctx.stroke();

      /* Dots – spacing follows zoom, phase aligns a dot with the origin. */
      if (dotPx < 2) return; // too dense to be meaningful
      const xPhase = ((originX % dotPx) + dotPx) % dotPx;
      const yPhase = ((originY % dotPx) + dotPx) % dotPx;
      let nearCount = 0;

      ctx.fillStyle = colors.dot;
      ctx.beginPath();
      for (let cx = xPhase; cx < w + dotPx; cx += dotPx) {
        const dx = cx - mx;
        const dx2 = dx * dx;
        const columnNear = dx2 < EFFECT_R2;
        for (let cy = yPhase; cy < h + dotPx; cy += dotPx) {
          if (columnNear) {
            const dy = cy - my;
            const d2 = dx2 + dy * dy;
            if (d2 < EFFECT_R2) {
              /* Cosine falloff: 1 at centre → 0 at edge */
              const t = Math.sqrt(d2) / EFFECT_RADIUS;
              const wave = (Math.cos(t * Math.PI) + 1) / 2;
              if (nearCount * 3 + 3 > near.length) {
                const grown = new Float32Array(near.length * 2);
                grown.set(near);
                near = grown;
              }
              near[nearCount * 3] = cx;
              near[nearCount * 3 + 1] = cy;
              near[nearCount * 3 + 2] = DOT_BASE_R * (1 + wave * (MAX_MULTIPLIER - 1));
              nearCount++;
              continue;
            }
          }
          ctx.moveTo(cx + DOT_BASE_R, cy);
          ctx.arc(cx, cy, DOT_BASE_R, 0, TAU);
        }
      }
      ctx.fill();

      if (nearCount > 0) {
        ctx.beginPath();
        for (let i = 0; i < nearCount; i++) {
          const x = near[i * 3], y = near[i * 3 + 1], r = near[i * 3 + 2];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }
    };

    const requestDraw = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    requestDrawRef.current = requestDraw;

    /* Match the backing store to the viewport (and pixel density) */
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      requestDraw();
    };
    resize();

    /* Hover ripple: mouse only (touch has no hover) */
    const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)');
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !hoverCapable.matches) return;
      mx = e.clientX;
      my = e.clientY;
      requestDraw();
    };
    const onLeave = () => {
      if (mx === FAR) return;
      mx = FAR;
      my = FAR;
      requestDraw();
    };

    /* Re-resolve colours when the theme changes */
    const observer = new MutationObserver(() => {
      colors = resolveThemeColors();
      requestDraw();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      requestDrawRef.current = () => {};
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  // Redraw whenever the view changes.
  useEffect(() => {
    viewRef.current = { panX: panOffsetXPx, panY: panOffsetPx, zoom, frame };
    requestDrawRef.current();
  }, [panOffsetPx, panOffsetXPx, zoom, frame]);

  return (
    <canvas
      ref={canvasRef}
      className="background-grid"
      aria-hidden="true"
    />
  );
};

export default BackgroundGrid;
