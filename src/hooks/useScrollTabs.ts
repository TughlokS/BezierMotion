import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

// ─────────────────────────────────────────────
//  useScrollTabs – for TabbedWindow. All tabs live in
//  one scroll area, one after the other, so scrolling from one to the next is
//  plain native scrolling. This keeps the selected tab in step with it, and
//  scrolls to a tab when it is picked.
//
//  Expects each tab's content in a direct child with data-tab={id}.
// ─────────────────────────────────────────────

// A section counts as current once it reaches this far up the scroll area
const READING_LINE = 0.5;

export function useScrollTabs<Id extends string>(
  scrollerRef: RefObject<HTMLDivElement | null>,
  activeTab: Id,
  onTabChange: (id: Id) => void,
) {
  const latest = useRef({ activeTab, onTabChange });
  // While scrolling to a picked tab, the ones passed on the way stay unselected
  const picked = useRef(false);

  useLayoutEffect(() => {
    latest.current = { activeTab, onTabChange };
  });

  const scrollToTab = useCallback((id: Id, behavior: ScrollBehavior) => {
    const section = scrollerRef.current?.querySelector<HTMLElement>(`:scope > [data-tab="${id}"]`);
    if (section) scrollerRef.current?.scrollTo({ top: section.offsetTop, behavior });
  }, [scrollerRef]);

  // Open at the tab that was selected last
  useLayoutEffect(() => {
    scrollToTab(latest.current.activeTab, 'instant');
  }, [scrollToTab]);

  // Everything but the current section steps back (see .window__page). Set
  // here and not by React, so that passing a section never renders the pages.
  useLayoutEffect(() => {
    for (const section of (scrollerRef.current?.children ?? []) as HTMLCollectionOf<HTMLElement>) {
      section.toggleAttribute('data-current', section.dataset.tab === activeTab);
    }
  }, [scrollerRef, activeTab]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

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
  }, [scrollerRef]);

  return useCallback(
    (id: Id) => {
      picked.current = true;
      latest.current.onTabChange(id);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollToTab(id, reduced ? 'instant' : 'smooth');
    },
    [scrollToTab],
  );
}
