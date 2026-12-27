import { useEffect } from 'react';
import type { RefObject } from 'react';
import { springStep } from '../utils/spring';
import type { SpringConfig } from '../utils/spring';

// ─────────────────────────────────────────────
//  useSectionSnap – a scroll area with sections never rests between two of
//  them: it glides on to the next one, or back if that was barely touched.
//  Inside a section, scrolling stays completely free.
//
//  This is for mice and trackpads. On touch screens the browser does it
//  (scroll-snap in TabbedWindow.css): it knows where a flick will end, so it
//  can aim at a section from the start.
//
//  Scrolling itself is left to the browser. The glide starts when
//    • no input came for a moment, or
//    • a trackpad flick is fading out. Waiting for its last pixels would feel
//      late, so the glide takes over at the speed the flick still has.
//      The rest of the flick is held back, or it would push past the target.
//  Any new input stops it at once.
// ─────────────────────────────────────────────

const IDLE_MS = 100;
const RETURN_MS = 350;    // going back waits longer: a slow wheel may still be on its way
const COMMIT = 0.15;      // share of the height to scroll into a section to go there
const FADING_STEPS = 6;   // wheel events that only got smaller…
const FADING_DELTA = 12;  // …down to this many pixels: a flick running out
const RENEWED = 1.5;      // a step this much bigger than the last is a new gesture
const MAX_HOLD_MS = 900;  // never hold wheel input back for longer than this
const GLIDE: SpringConfig = { stiffness: 260, damping: 32, mass: 1 };
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

export function useSectionSnap(scrollerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || window.matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches) return;

    let byUser = false;  // scrolling by code, e.g. to a picked tab, is left alone
    let held = false;    // the mouse is down, maybe on the scrollbar
    let direction = 0;
    let speed = 0;       // px per second
    let last = { top: scroller.scrollTop, time: 0 };
    let idle = 0;
    let raf = 0;
    let steps: number[] = []; // sizes of the latest wheel events, as long as they shrink
    let lastWheel = 0;

    /** Where to go from between two sections; null anywhere else. */
    const findTarget = () => {
      const { scrollTop: top, clientHeight: height } = scroller;
      for (const section of scroller.children as HTMLCollectionOf<HTMLElement>) {
        const start = section.offsetTop;
        const previousEnd = start - height;
        if (top <= previousEnd + 1 || top >= start - 1) continue;
        const goesDown = direction > 0 ? top - previousEnd > height * COMMIT : start - top <= height * COMMIT;
        return goesDown ? start : previousEnd;
      }
      return null;
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      scroller.style.overflowY = '';
    };

    const snap = (duringFlick = false) => {
      window.clearTimeout(idle);
      if (!byUser || held || raf) return;
      const target = findTarget();
      byUser = target !== null;
      if (target === null) return;
      const pause = performance.now() - last.time;
      if ((target - scroller.scrollTop) * direction < 0 && pause < RETURN_MS) {
        wait(RETURN_MS - pause);
        return;
      }

      // Browsers don't let a flick be cancelled halfway, but they do let the
      // area stop scrolling. Its scrollbar space is reserved, so nothing shifts.
      if (duringFlick) scroller.style.overflowY = 'hidden';
      const started = performance.now();
      let distance = scroller.scrollTop - target;
      // Carry on at the current speed, unless that leads away from the target
      let before = started;
      let velocity = before - last.time < 50 && speed * distance < 0 ? speed : 0;
      const frame = (now: number) => {
        const { xx, xv, vx, vv } = springStep(GLIDE, Math.min(Math.max(now - before, 0), 50) / 1000);
        before = now;
        [distance, velocity] = [xx * distance + xv * velocity, vx * distance + vv * velocity];
        const done = Math.abs(distance) < 0.5 && Math.abs(velocity) < 20;
        scroller.scrollTop = target + (done ? 0 : distance);
        const flickGoesOn = duringFlick && now - lastWheel < IDLE_MS && now - started < MAX_HOLD_MS;
        if (done && !flickGoesOn) {
          stop();
          byUser = false;
        } else {
          raf = requestAnimationFrame(frame);
        }
      };
      raf = requestAnimationFrame(frame);
    };

    const wait = (ms = IDLE_MS) => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => snap(), ms);
    };

    const onScroll = () => {
      const now = performance.now();
      const { scrollTop: top } = scroller;
      const moved = top - last.top;
      const elapsed = now - last.time;
      last = { top, time: now };
      if (held) byUser = true; // scrolled while the mouse is down: that is the scrollbar
      if (raf || !moved) return;
      direction = Math.sign(moved);
      speed = elapsed < 100 ? (moved / Math.max(elapsed, 4)) * 1000 : 0;
      wait();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY) return; // zooming, or sideways
      const now = performance.now();
      const size = Math.abs(e.deltaY);
      const previous = steps.at(-1) ?? 0;
      const isNew = now - lastWheel > IDLE_MS || Math.sign(e.deltaY) !== direction || size > previous * RENEWED + 2;
      lastWheel = now;

      if (raf && !isNew) {
        steps.push(size); // the rest of the flick that the glide took over
        return;
      }
      stop();
      byUser = true;
      direction = Math.sign(e.deltaY);
      steps = isNew || size > previous ? [size] : [...steps.slice(1 - FADING_STEPS), size];
      wait();
      if (steps.length === FADING_STEPS && size <= FADING_DELTA && size < steps[0] * 0.8) snap(true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      stop();
      if (!SCROLL_KEYS.includes(e.key)) return;
      byUser = true;
      wait();
    };
    const onPointerDown = (e: PointerEvent) => {
      byUser = raf !== 0; // a glide that gets interrupted is finished later
      stop();
      held = scroller.contains(e.target as Node);
      if (!held) wait();
    };
    const release = () => {
      held = false;
      wait();
    };
    // Letting go of a scrollbar only shows in the next mouse move
    const onPointer = (e: PointerEvent) => {
      // A finger that scrolls is reported as cancelled, but it is still there
      const goesOn = e.type === 'pointermove' ? e.buttons : e.type === 'pointercancel' && e.pointerType === 'touch';
      if (held && !goesOn) release();
    };

    scroller.addEventListener('scroll', onScroll, { passive: true });
    scroller.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    scroller.addEventListener('touchend', release, { passive: true });
    window.addEventListener('pointerup', onPointer);
    window.addEventListener('pointercancel', onPointer);
    window.addEventListener('pointermove', onPointer);
    return () => {
      stop();
      window.clearTimeout(idle);
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
      scroller.removeEventListener('touchend', release);
      window.removeEventListener('pointerup', onPointer);
      window.removeEventListener('pointercancel', onPointer);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [scrollerRef]);
}
