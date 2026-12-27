import { useCallback, useEffect, useRef, useState } from 'react';
import { EASING_LIST, isEasingType } from '../easing';
import type { Easing, EasingType, Values } from '../easing';
import { RENAMED_PRESETS, readValues } from '../easing/presets';
import type { Preset } from '../easing/presets';
import { DURATION_MAX, DURATION_MIN } from '../utils/durationStops';
import { storage } from '../utils/storage';

// ─────────────────────────────────────────────
//  What is on the canvas. Every easing type keeps its own values, duration and
//  preset, so switching between types never loses anything. Kept in this
//  browser: a reloaded (or evicted mobile) tab picks up where you left off.
// ─────────────────────────────────────────────

const SESSION_KEY = 'bezierMotion.session';

export interface EasingState {
  values: Values;
  /** Seconds */
  duration: number;
  /** The preset picked last; several can have the same values */
  presetId: string | null;
}

export interface Session {
  type: EasingType;
  states: Record<EasingType, EasingState>;
}

function readState({ type, initial }: Easing, stored: unknown): EasingState {
  const saved = (stored ?? {}) as Partial<Record<keyof EasingState, unknown>>;
  const values = readValues(type, saved.values);
  if (!values) return initial;
  const { duration, presetId } = saved;
  return {
    values,
    duration: typeof duration === 'number' && duration >= DURATION_MIN && duration <= DURATION_MAX ? duration : initial.duration,
    presetId: typeof presetId === 'string' ? RENAMED_PRESETS[presetId] ?? presetId : null,
  };
}

function readSession(): Session {
  const raw = storage.getJSON<Record<string, unknown> | null>(SESSION_KEY, null) ?? {};
  const states = {} as Session['states'];
  for (const easing of EASING_LIST) {
    // Before there were types, the whole session was one curve
    const isOld = easing.type === 'curve' && Array.isArray(raw.curve);
    states[easing.type] = readState(easing, isOld ? { ...raw, values: raw.curve } : raw[easing.type]);
  }
  return { type: isEasingType(raw.type) ? raw.type : 'curve', states };
}

const writeSession = ({ type, states }: Session) => storage.setJSON(SESSION_KEY, { type, ...states });

export function useEasingState() {
  const [session, setSession] = useState(readSession);
  // Always the newest state, so several changes in one frame add up
  const latest = useRef(session);

  const restore = useCallback((next: Session) => {
    latest.current = next;
    setSession(next);
  }, []);

  /** Change the state of a type (the current one, unless another is named) and show it. */
  const update = useCallback((change: Partial<EasingState>, type = latest.current.type) => {
    const { states } = latest.current;
    restore({ type, states: { ...states, [type]: { ...states[type], ...change } } });
  }, [restore]);

  const setType = useCallback((type: EasingType) => update({}, type), [update]);
  const setValues = useCallback((values: Values) => update({ values }), [update]);
  const setDuration = useCallback((duration: number) => update({ duration }), [update]);
  const loadPreset = useCallback(
    ({ type, values, id }: Preset) => update({ values, presetId: id }, type),
    [update],
  );

  // Save shortly after the last change, and right away when the page is hidden
  useEffect(() => {
    const id = window.setTimeout(writeSession, 300, session);
    return () => window.clearTimeout(id);
  }, [session]);
  useEffect(() => {
    const flush = () => writeSession(latest.current);
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return { session, latest, restore, setType, setValues, setDuration, loadPreset };
}
