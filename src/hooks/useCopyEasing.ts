import { useCallback, useEffect, useRef, useState } from 'react';
import { useEasing, usePlayground } from '../context/PlaygroundContext';
import { exportEasing } from '../easing/export';
import { haptic } from '../utils/haptics';

/** Copy text, falling back to a hidden textarea where the async Clipboard API isn't allowed (http, old iOS). */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  // 16px avoids iOS zooming in; off-screen + fixed avoids any scroll jump.
  el.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px;';
  document.body.appendChild(el);
  const selection = document.getSelection();
  const previous = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
  el.select();
  el.setSelectionRange(0, text.length); // iOS needs an explicit range
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(el);
  if (previous && selection) {
    selection.removeAllRanges();
    selection.addRange(previous);
  }
  return ok;
}

/** Copies what is on the canvas in the user's chosen format; `copied` is true for 2 s after. */
export function useCopyEasing(): { copied: boolean; copy: () => Promise<void> } {
  const { easing, values } = useEasing();
  const { duration, copyFormats, templates, noSpaces, precision } = usePlayground();
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  const copy = useCallback(async () => {
    const ok = await copyText(exportEasing(easing.type, values, duration, { copyFormats, templates, noSpaces, precision }));
    if (!ok) return;
    haptic(10);
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }, [easing, values, duration, copyFormats, templates, noSpaces, precision]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { copied, copy };
}
