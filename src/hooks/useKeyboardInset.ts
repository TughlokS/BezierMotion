import { useEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Keeps a bottom-anchored element above the on-screen keyboard.
 *
 * The keyboard shrinks the *visual* viewport but not the layout one, so a
 * dock pinned to the bottom ends up underneath it. The covered height is
 * written to `--keyboard-inset` on the element, and `data-keyboard` is set
 * while it is up so CSS can drop what isn't needed while typing.
 */
export function useKeyboardInset(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const vv = window.visualViewport;
    const el = ref.current;
    if (!vv || !el) return;
    const sync = () => {
      const covered = vv.scale > 1.01 ? 0 : window.innerHeight - vv.height - vv.offsetTop;
      const open = covered > 80; // smaller differences are browser toolbars collapsing
      el.style.setProperty('--keyboard-inset', `${open ? Math.round(covered) : 0}px`);
      el.toggleAttribute('data-keyboard', open);
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => {
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
    };
  }, [ref]);
}
