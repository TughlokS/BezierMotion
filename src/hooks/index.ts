import { useState, useCallback, useMemo, useSyncExternalStore } from 'react';
import { storage } from '../utils/storage';

// ─────────────────────────────────────────────
//  useSetting – one setting, kept in localStorage as text. `parse` turns what
//  is stored (or null) into a valid value; it and `serialize` must be stable.
// ─────────────────────────────────────────────

export function useSetting<T>(
  key: string,
  parse: (stored: string | null) => T,
  serialize: (value: T) => string = String,
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => parse(storage.get(key)));
  const save = useCallback((next: T) => {
    setValue(next);
    storage.set(key, serialize(next));
  }, [key, serialize]);
  return [value, save];
}

// ─────────────────────────────────────────────
//  useMediaQuery  – responsive helper
// ─────────────────────────────────────────────

export function useMediaQuery(query: string): boolean {
  // One MediaQueryList per query (matchMedia allocates a new one per call)
  const mql = useMemo(() => window.matchMedia(query), [query]);
  const subscribe = useCallback(
    (onChange: () => void) => {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [mql],
  );
  return useSyncExternalStore(subscribe, () => mql.matches, () => false);
}
