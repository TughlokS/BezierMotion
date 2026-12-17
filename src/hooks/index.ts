import { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from 'react';
import { storage } from '../utils/storage';

// ─────────────────────────────────────────────
//  useLocalStorage  – persist state in localStorage
//
//  The setter is stable and accepts a value or an updater function.
//  Persistence happens in an effect so a failed write (private mode,
//  quota) can never interrupt a state update.
// ─────────────────────────────────────────────

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => storage.getJSON<T>(key, initialValue));

  useEffect(() => {
    storage.setJSON(key, storedValue);
  }, [key, storedValue]);

  const setValue = useCallback((value: T | ((prev: T) => T)) => {
    setStoredValue(value);
  }, []);

  return [storedValue, setValue];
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
