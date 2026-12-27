import { useCallback, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useMediaQuery, useSetting } from './index';

export type ThemeMode = 'light' | 'dark' | 'auto';

const parseMode = (stored: string | null): ThemeMode =>
  stored === 'light' || stored === 'dark' ? stored : 'auto';

/** Keep the browser's toolbar colour (mobile) in step with the app background. */
function syncThemeColorMeta(): void {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--color-bg-subtle').trim();
  if (!color) return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = color;
}

/** Light, dark or whatever the system uses. A change spreads out from the button that made it. */
export function useThemeMode() {
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [themeMode, saveThemeMode] = useSetting('theme-mode', parseMode);
  const isDarkResolved = themeMode === 'auto' ? systemDark : themeMode === 'dark';

  const setThemeMode = useCallback((mode: ThemeMode, triggerElement: HTMLElement | null) => {
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const nextIsDark = mode === 'auto' ? systemPrefersDark : (mode === 'dark');
    const currentIsDark = themeMode === 'auto' ? systemPrefersDark : (themeMode === 'dark');
    const shouldAnimate = nextIsDark !== currentIsDark;

    const applyAttr = () => {
      if (nextIsDark) document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');
    };

    if (!shouldAnimate || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      saveThemeMode(mode);
      applyAttr();
      return;
    }

    const { top, left, width, height } = triggerElement
      ? triggerElement.getBoundingClientRect()
      : { top: window.innerHeight / 2, left: window.innerWidth / 2, width: 0, height: 0 };

    const x = left + width / 2;
    const y = top + height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = document.startViewTransition(() => {
      flushSync(() => saveThemeMode(mode));
      applyAttr();
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 600,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    }).catch(() => { /* transition skipped */ });
  }, [themeMode, saveThemeMode]);

  // Apply the resolved theme (also follows OS changes while in "auto").
  useEffect(() => {
    if (isDarkResolved) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    syncThemeColorMeta();
  }, [isDarkResolved]);

  return { themeMode, isDarkResolved, setThemeMode };
}
