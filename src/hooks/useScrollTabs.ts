import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

// ─────────────────────────────────────────────
//  useScrollTabs – for the tabbed windows (settings, info). All tabs live in
//  one scroll area, one after the other, so scrolling from one to the next is
//  plain native scrolling. This keeps the selected tab in step with it, and
//  scrolls to a tab when it is picked.
//
//  Expects each tab's content in a direct child with data-tab={id}.
// ─────────────────────────────────────────────

// A section counts as current once it reaches this far up the scroll area
const READING_LINE = 0.35;

export function useScrollTabs<Id extends string>(
  activeTab: Id,
  onTabChange: (id: Id) => void,
  isOpen: boolean,
) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ activeTab, onTabChange });
  // While scrolling to a picked tab, the ones passed on the way stay unselected
  const picked = useRef(false);

  useLayoutEffect(() => {
    latest.current = { activeTab, onTabChange };
  });

  const scrollToTab = useCallback((id: Id, behavior: ScrollBehavior) => {
    const scroller = scrollerRef.current;
    const section = scroller?.querySelector<HTMLElement>(`:scope > [data-tab="${id}"]`);
    if (!scroller || !section) return;
    const gap = parseFloat(getComputedStyle(scroller).paddingTop);
    scroller.scrollTo({ top: section.offsetTop - gap, behavior });
  }, []);

  // Open at the tab that was selected last
  useLayoutEffect(() => {
    if (isOpen) scrollToTab(latest.current.activeTab, 'instant');
  }, [isOpen, scrollToTab]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!isOpen || !scroller) return;

    const onScroll = () => {
      if (picked.current) return;
      const line = scroller.scrollTop + scroller.clientHeight * READING_LINE;
      let current: HTMLElement | null = null;
      for (const section of scroller.children as HTMLCollectionOf<HTMLElement>) {
        if (current && section.offsetTop > line) break;
        current = section;
      }
      const id = current?.dataset.tab as Id | undefined;
      if (id && id !== latest.current.activeTab) latest.current.onTabChange(id);
    };
    const onUserInput = () => {
      picked.current = false;
    };

    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    scroller.addEventListener('scroll', onScroll, { passive: true });
    inputs.forEach((type) => scroller.addEventListener(type, onUserInput, { passive: true }));
    return () => {
      picked.current = false;
      scroller.removeEventListener('scroll', onScroll);
      inputs.forEach((type) => scroller.removeEventListener(type, onUserInput));
    };
  }, [isOpen]);

  const pickTab = useCallback(
    (id: Id) => {
      picked.current = true;
      latest.current.onTabChange(id);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollToTab(id, reduced ? 'instant' : 'smooth');
    },
    [scrollToTab],
  );

  return { scrollerRef, pickTab };
}
