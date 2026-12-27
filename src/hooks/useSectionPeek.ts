import { useEffect } from 'react';
import type { RefObject } from 'react';

// ─────────────────────────────────────────────
//  useSectionPeek – touch screens: a hard flick that is stopped by the end of
//  its section runs on a little, showing the neighbouring section, and settles
//  back. It hints that another flick goes there.
//
//  The browser keeps doing the scrolling (scroll-snap in TabbedWindow.css).
//  The peek is a transform on top of it that starts while the scroll is still
//  slowing down, so the two read as one movement. It moves the pages' bodies
//  and not the pages, which are what the browser snaps to.
// ─────────────────────────────────────────────

const SAMPLE_MS = 80;      // the finger's speed is measured over its last moments
const COAST_MS = 400;      // a flick coasts about this long times its speed
const MIN_EXCESS = 200;    // px it must want to go beyond the end…
const FULL_EXCESS = 1200;  // …and from where on the peek is at its largest
const PEEK = [36, 104];    // px, smallest and largest
const LEAD_MS = 110;       // starts this long before the scroll would arrive
const PEEK_MS = 720;
const CATCH_MS = 140;      // a new touch lets go of the peek this quickly

export function useSectionPeek(scrollerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !window.matchMedia('(pointer: coarse) and (prefers-reduced-motion: no-preference)').matches) return;

    let samples: { y: number; time: number }[] = [];
    let flick: { end: number; direction: number; peek: number; bodies: Element[] } | null = null;
    let last = { top: 0, time: 0 };
    let peeks: Animation[] = [];

    const onTouchStart = () => {
      samples = [];
      flick = null;
      for (const peek of peeks) {
        const body = (peek.effect as KeyframeEffect).target;
        if (peek.playState !== 'running' || !body) continue;
        const { transform } = getComputedStyle(body);
        peek.cancel();
        body.animate({ transform: [transform, 'none'] }, { duration: CATCH_MS, easing: 'ease-out' });
      }
      peeks = [];
    };

    const onTouchMove = (e: TouchEvent) => {
      const time = performance.now();
      samples = samples.filter((s) => time - s.time < SAMPLE_MS);
      samples.push({ y: e.touches[0].clientY, time });
    };

    const onTouchEnd = (e: TouchEvent) => {
      const first = samples[0];
      const now = performance.now();
      if (e.touches.length || !first || now - samples[samples.length - 1].time > SAMPLE_MS) return;
      const speed = (first.y - samples[samples.length - 1].y) / Math.max(now - first.time, 1);
      const direction = Math.sign(speed);

      const { scrollTop: top, clientHeight: height } = scroller;
      const pages = [...scroller.children] as HTMLElement[];
      const index = pages.findIndex((p) => top >= p.offsetTop - 1 && top <= p.offsetTop + p.offsetHeight - height + 1);
      const page = pages[index];
      const neighbour = pages[index + direction];
      if (!page || !neighbour || neighbour === page) return;

      const end = direction > 0 ? page.offsetTop + page.offsetHeight - height : page.offsetTop;
      const excess = Math.abs(speed) * COAST_MS - Math.abs(end - top);
      if (Math.abs(end - top) < 2 || excess < MIN_EXCESS) return;
      const strength = Math.min((excess - MIN_EXCESS) / (FULL_EXCESS - MIN_EXCESS), 1);
      flick = {
        end,
        direction,
        peek: -direction * (PEEK[0] + (PEEK[1] - PEEK[0]) * strength),
        bodies: [page.children[0], neighbour.children[0]],
      };
      last = { top, time: now };
    };

    const onScroll = () => {
      if (!flick) return;
      const now = performance.now();
      const { scrollTop: top } = scroller;
      const speed = Math.abs(top - last.top) / Math.max(now - last.time, 1);
      last = { top, time: now };
      if ((top - flick.end) * flick.direction > 2) flick = null; // on its way to the next page
      if (!flick || Math.abs(flick.end - top) > Math.max(speed * LEAD_MS, 2)) return;
      const { peek, bodies } = flick;
      flick = null;
      peeks = bodies.map((body) =>
        body.animate(
          [
            { transform: 'none', easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
            { transform: `translateY(${peek}px)`, offset: 0.42, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
            { transform: 'none' },
          ],
          PEEK_MS,
        ),
      );
    };

    const options = { passive: true };
    scroller.addEventListener('touchstart', onTouchStart, options);
    scroller.addEventListener('touchmove', onTouchMove, options);
    scroller.addEventListener('touchend', onTouchEnd, options);
    scroller.addEventListener('scroll', onScroll, options);
    return () => {
      scroller.removeEventListener('touchstart', onTouchStart);
      scroller.removeEventListener('touchmove', onTouchMove);
      scroller.removeEventListener('touchend', onTouchEnd);
      scroller.removeEventListener('scroll', onScroll);
    };
  }, [scrollerRef]);
}
