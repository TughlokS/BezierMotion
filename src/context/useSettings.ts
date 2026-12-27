import { useCallback, useMemo, useState } from 'react';
import { LOOP_PAUSE_OPTIONS, PRECISION_OPTIONS, SNAP_STEP_OPTIONS } from '../constants';
import { EASING_LIST } from '../easing';
import type { EasingType } from '../easing';
import { COPY_FORMATS, CUSTOM_FORMAT, DEFAULT_TEMPLATES } from '../easing/export';
import type { ExportSettings } from '../easing/export';
import { useSetting } from '../hooks';
import { useThemeColor } from '../hooks/useThemeColor';
import { useThemeMode } from '../hooks/useThemeMode';
import type { ThemeMode } from '../hooks/useThemeMode';
import { storage } from '../utils/storage';

// ─────────────────────────────────────────────
//  Settings – everything in the Settings window, kept in this browser.
// ─────────────────────────────────────────────

export type LoopMode = 'pingpong' | 'restart';

export interface SettingsState extends ExportSettings {
  setCopyFormat: (type: EasingType, format: string) => void;
  setTemplate: (type: EasingType, template: string) => void;
  setNoSpaces: (v: boolean) => void;
  setPrecision: (p: number) => void;
  /** Preview loop: play forward then backward, or always restart from the start */
  loopMode: LoopMode;
  setLoopMode: (m: LoopMode) => void;
  /** Seconds to hold at each end of the preview loop */
  loopPause: number;
  setLoopPause: (s: number) => void;
  /** Whether the click burst effect is shown */
  clickEffect: boolean;
  setClickEffect: (v: boolean) => void;
  snapToGrid: boolean;
  setSnapToGrid: (v: boolean) => void;
  snapStep: number;
  setSnapStep: (v: number) => void;
  activeColor: string;
  setActiveColor: (v: string) => void;
  themeMode: ThemeMode;
  isDarkResolved: boolean;
  setThemeMode: (mode: ThemeMode, triggerElement: HTMLElement | null) => void;
  /** Restore every setting to its default (does not touch presets) */
  resetSettings: () => void;
}

type PerType = Record<EasingType, string>;

const DEFAULT_FORMATS: PerType = { curve: 'css', spring: 'css', bounce: 'css' };

const isFormat = (type: EasingType, id: unknown): id is string =>
  id === CUSTOM_FORMAT || COPY_FORMATS[type].some((f) => f.id === id);

const parseJSON = (stored: string | null): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(stored ?? 'null');
    return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

/** Before there were types, one format was stored for the curve. */
function parseFormats(stored: string | null): PerType {
  const formats = parseJSON(stored) ?? { curve: storage.get('setting-copy-format') };
  const result = { ...DEFAULT_FORMATS };
  for (const { type } of EASING_LIST) {
    const id = formats[type];
    if (isFormat(type, id)) result[type] = id;
  }
  return result;
}

/** The custom format used to be five separate texts around the four values. */
function convertOldTemplate(): string {
  const old = parseJSON(storage.get('setting-custom-fields'));
  if (!old) return DEFAULT_TEMPLATES.curve;
  const [prefix, d1, d2, d3, suffix] = ['prefix', 'd1', 'd2', 'd3', 'suffix'].map((k) => (typeof old[k] === 'string' ? old[k] : ''));
  if (!(prefix + d1 + d2 + d3 + suffix)) return DEFAULT_TEMPLATES.curve;
  return `${prefix}{x1}${d1}{y1}${d2}{x2}${d3}{y2}${suffix}`;
}

function parseTemplates(stored: string | null): PerType {
  const templates = parseJSON(stored) ?? { curve: convertOldTemplate() };
  const result = { ...DEFAULT_TEMPLATES };
  for (const { type } of EASING_LIST) {
    const text = templates[type];
    if (typeof text === 'string') result[type] = text;
  }
  return result;
}

const oneOf = (allowed: number[], fallback: number) => (stored: string | null) => {
  const n = parseFloat(stored ?? '');
  return allowed.includes(n) ? n : fallback;
};
const parsePrecision = oneOf(PRECISION_OPTIONS, 2);
const parseLoopPause = oneOf(LOOP_PAUSE_OPTIONS, 0.5);
const parseSnapStep = oneOf(SNAP_STEP_OPTIONS, 0.1);
const parseLoopMode = (stored: string | null): LoopMode => (stored === 'restart' ? 'restart' : 'pingpong');
const isTrue = (stored: string | null) => stored === 'true';
const isNotFalse = (stored: string | null) => stored !== 'false';

export function useSettings(): SettingsState {
  const [copyFormats, setCopyFormats] = useSetting('setting-copy-formats', parseFormats, JSON.stringify);
  const [templates, setTemplates] = useSetting('setting-copy-templates', parseTemplates, JSON.stringify);
  const [noSpaces, setNoSpaces] = useSetting('setting-no-spaces', isTrue);
  const [precision, setPrecision] = useSetting('setting-precision', parsePrecision);
  const [loopMode, setLoopMode] = useSetting('setting-loop-mode', parseLoopMode);
  const [loopPause, setLoopPause] = useSetting('setting-loop-pause', parseLoopPause);
  const [clickEffect, setClickEffect] = useSetting('setting-click-effect', isNotFalse);
  const [snapStep, setSnapStep] = useSetting('app-grid-snap-step', parseSnapStep);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const { activeColor, setActiveColor } = useThemeColor('coral');
  const { themeMode, isDarkResolved, setThemeMode } = useThemeMode();

  const setCopyFormat = useCallback(
    (type: EasingType, format: string) => setCopyFormats({ ...copyFormats, [type]: format }),
    [copyFormats, setCopyFormats],
  );
  const setTemplate = useCallback(
    (type: EasingType, template: string) => setTemplates({ ...templates, [type]: template }),
    [templates, setTemplates],
  );

  const resetSettings = useCallback(() => {
    setCopyFormats(DEFAULT_FORMATS);
    setTemplates(DEFAULT_TEMPLATES);
    setNoSpaces(false);
    setPrecision(2);
    setLoopMode('pingpong');
    setLoopPause(0.5);
    setClickEffect(true);
    setSnapStep(0.1);
    setActiveColor('coral');
    setThemeMode('auto', null);
  }, [setCopyFormats, setTemplates, setNoSpaces, setPrecision, setLoopMode, setLoopPause,
      setClickEffect, setSnapStep, setActiveColor, setThemeMode]);

  return useMemo(() => ({
    copyFormats, setCopyFormat, templates, setTemplate, noSpaces, setNoSpaces, precision, setPrecision,
    loopMode, setLoopMode, loopPause, setLoopPause, clickEffect, setClickEffect,
    snapToGrid, setSnapToGrid, snapStep, setSnapStep,
    activeColor, setActiveColor, themeMode, isDarkResolved, setThemeMode, resetSettings,
  }), [
    copyFormats, setCopyFormat, templates, setTemplate, noSpaces, setNoSpaces, precision, setPrecision,
    loopMode, setLoopMode, loopPause, setLoopPause, clickEffect, setClickEffect,
    snapToGrid, snapStep, setSnapStep,
    activeColor, setActiveColor, themeMode, isDarkResolved, setThemeMode, resetSettings,
  ]);
}
