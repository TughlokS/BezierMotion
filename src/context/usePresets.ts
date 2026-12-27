import { useCallback, useMemo } from 'react';
import { isEasingType } from '../easing';
import type { EasingType, Values } from '../easing';
import { BUILT_IN_PRESETS, readValues } from '../easing/presets';
import type { Preset } from '../easing/presets';
import { useSetting } from '../hooks';
import { storage } from '../utils/storage';

const PRESETS_KEY = 'bezierMotion.presets';
const OLD_PRESETS_KEY = 'bezierMotion.customPresets'; // from before there were types: curves only

interface OldPreset {
  id: unknown;
  title: unknown;
  bezierValue?: { cp1?: { X?: unknown; Y?: unknown }; cp2?: { X?: unknown; Y?: unknown } };
}

const convertOld = ({ id, title, bezierValue: b }: OldPreset) =>
  ({ id, title, type: 'curve', values: [b?.cp1?.X, b?.cp1?.Y, b?.cp2?.X, b?.cp2?.Y] });

/** The user's own presets. Anything unreadable is left out instead of breaking the app. */
function parsePresets(stored: string | null): Preset[] {
  const old = () => {
    const list = storage.getJSON<unknown>(OLD_PRESETS_KEY, []);
    return Array.isArray(list) ? list.filter(Boolean).map(convertOld) : [];
  };
  const list = stored === null ? old() : storage.getJSON<unknown>(PRESETS_KEY, []);
  if (!Array.isArray(list)) return [];
  return list.flatMap((p: Partial<Record<keyof Preset, unknown>> | null) => {
    if (!p || typeof p.id !== 'string' || typeof p.title !== 'string' || !isEasingType(p.type)) return [];
    const values = readValues(p.type, p.values);
    return values ? [{ id: p.id, title: p.title, type: p.type, values, isLocked: false }] : [];
  });
}

/** Built-in presets plus the user's own, which are kept in this browser. */
export function usePresets() {
  const [own, setOwn] = useSetting(PRESETS_KEY, parsePresets, JSON.stringify);
  const presets = useMemo(() => [...BUILT_IN_PRESETS, ...own], [own]);

  const addPreset = useCallback((title: string, type: EasingType, values: Values) => {
    const preset: Preset = { id: `custom-${Date.now()}`, title, type, values, isLocked: false };
    setOwn([...own, preset]);
    return preset;
  }, [own, setOwn]);

  /** Removes the ones that don't pass. Returns a function that brings them back. */
  const keepPresets = useCallback((passes: (preset: Preset) => boolean) => {
    setOwn(own.filter(passes));
    return () => setOwn(own);
  }, [own, setOwn]);

  return { presets, ownCount: own.length, addPreset, keepPresets };
}
