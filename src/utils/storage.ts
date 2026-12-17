// ─────────────────────────────────────────────
//  storage – localStorage that never throws.
//
//  Mobile browsers can refuse writes (Safari private mode, storage
//  pressure, quota exceeded). A failed write must never break the UI,
//  so every access is guarded and falls back silently.
// ─────────────────────────────────────────────

export const storage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  set(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Quota exceeded or storage disabled – keep working in memory.
    }
  },

  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },

  getJSON<T>(key: string, fallback: T): T {
    const raw = storage.get(key);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  setJSON(key: string, value: unknown): void {
    try {
      storage.set(key, JSON.stringify(value));
    } catch {
      // ignore (e.g. circular data)
    }
  },
};
