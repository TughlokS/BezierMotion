import React, { useLayoutEffect, useRef } from 'react';
import { useView } from '../../context/PlaygroundContext';

// ─────────────────────────────────────────────
//  StageFrame – the free canvas area between the UI chrome.
//
//  The element is laid out by CSS (each layout positions it), measured
//  here, and published to the view context. The curve is then fitted and
//  centred inside it, so it never hides under panels, the dock, or a
//  notch – on any screen size or orientation.
// ─────────────────────────────────────────────

interface Props {
  className: string;
  children?: React.ReactNode;
}

const StageFrame: React.FC<Props> = ({ className, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { setFrame } = useView();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;

    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      // setFrame ignores unchanged values, so redundant calls are free
      setFrame({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure(); // before first paint, so the curve is fitted on the very first frame

    // Size changes (dock collapse, rotation, window resize) – measured right
    // after layout, before paint. Position-only changes come via resize events.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      cancelAnimationFrame(raf);
    };
  }, [setFrame]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

export default StageFrame;
