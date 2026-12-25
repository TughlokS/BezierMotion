import React, { createContext, useContext, useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useAnimationEngine } from '../hooks/useAnimationEngine';
import { useLocalStorage, useMediaQuery } from '../hooks';
import { useThemeColor } from '../hooks/useThemeColor';
import { storage } from '../utils/storage';
import { tween } from '../utils/spring';
import { haptic } from '../utils/haptics';
import { presetMatches } from '../utils/presetMatch';
import { PRECISION_OPTIONS, LOOP_PAUSE_OPTIONS, SNAP_STEP_OPTIONS } from '../constants';
import type { TweenHandle } from '../utils/spring';
import { fitView, handlesInView, sameView } from '../utils/viewTransform';
import type { Frame, PanZoom } from '../utils/viewTransform';
import type { CopyFormat } from '../types/settings';

// localStorage keys
const CUSTOM_PRESETS_KEY = 'bezierMotion.customPresets'; // user-saved presets (defaults stay in code)
const SESSION_KEY = 'bezierMotion.session';              // the curve you were working on

// ─────────────────────────────────────────────
//  Playground state, split by update frequency
//
//  • ViewContext  – pan / zoom / stage frame. Changes every frame while
//                   panning, pinching or resetting the view.
//  • CurveContext – the four curve values + which handle is active.
//                   Changes every frame while dragging a handle.
//  • PlaygroundContext – everything else (presets, settings, modals,
//                   theme, duration). Changes rarely.
//
//  Components subscribe only to what they render, so dragging a handle
//  no longer re-renders the presets list, settings, toolbars, etc.
// ─────────────────────────────────────────────

export interface BezierCP { X: number; Y: number; }

export interface Preset {
  id: string;
  title: string;
  bezierValue: { cp1: BezierCP; cp2: BezierCP };
  isFavorite: boolean;
  isLocked: boolean;
}

export type CurveValues = [number, number, number, number];
export type HandleId = 'p1' | 'p2';
export type LoopMode = 'pingpong' | 'restart';
export type ThemeMode = 'light' | 'dark' | 'auto';


const DEFAULT_CURVE: CurveValues = [0.42, 0, 0.58, 1];
const DEFAULT_DURATION = 0.5;

// ── Default locked presets ───────────────────
const DEFAULT_PRESETS: Preset[] = [
  { id: 'linear',          title: 'Linear',         bezierValue: { cp1: { X: 0,   Y: 0    }, cp2: { X: 1,   Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'ease',            title: 'Ease',            bezierValue: { cp1: { X: 0.25,Y: 0.1  }, cp2: { X: 0.25,Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'ease-in',         title: 'Ease-In',         bezierValue: { cp1: { X: 0.42,Y: 0    }, cp2: { X: 1,   Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'ease-out',        title: 'Ease-Out',        bezierValue: { cp1: { X: 0,   Y: 0    }, cp2: { X: 0.58,Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'ease-in-out',     title: 'Ease-In-Out',     bezierValue: { cp1: { X: 0.42,Y: 0    }, cp2: { X: 0.58,Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'elastic-in',      title: 'Elastic-In',      bezierValue: { cp1: { X: 0.5, Y: -0.5 }, cp2: { X: 1,   Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'elastic-out',     title: 'Elastic-Out',     bezierValue: { cp1: { X: 0,   Y: 0    }, cp2: { X: 0.5, Y: 1.5 } }, isFavorite: false, isLocked: true },
  { id: 'elastic-in-out',  title: 'Elastic-In-Out',  bezierValue: { cp1: { X: 0.5, Y: -0.5 }, cp2: { X: 0.5, Y: 1.5 } }, isFavorite: false, isLocked: true },
  { id: 'anticipate',      title: 'Anticipate',      bezierValue: { cp1: { X: 1,   Y: 0    }, cp2: { X: 0,   Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'overshoot',       title: 'Overshoot',       bezierValue: { cp1: { X: 0,   Y: 1    }, cp2: { X: 0,   Y: 1   } }, isFavorite: false, isLocked: true },
  { id: 'glitch',          title: 'Glitch',          bezierValue: { cp1: { X: 1,   Y: 2    }, cp2: { X: 0,   Y: -1  } }, isFavorite: false, isLocked: true },
  { id: 'bounce',          title: 'Bounce',          bezierValue: { cp1: { X: 0.5, Y: 2.2  }, cp2: { X: 0,   Y: 0   } }, isFavorite: false, isLocked: true },
];

// ── Context shapes ───────────────────────────

export interface ViewState {
  panOffsetPx: number;
  panOffsetXPx: number;
  zoom: number;
  /** the user panned or zoomed */
  moveView: (v: PanZoom) => void;
  /** Stage rectangle (viewport px) the curve is fitted and centred in */
  frame: Frame;
  setFrame: (f: Frame) => void;
  /** true when the user moved the view, or a handle was dragged out of it — drives Reset view */
  canResetView: boolean;
  /** animate pan + zoom back to the view that fits the curve (no-op if already there) */
  resetView: () => void;
  /** stop an in-progress reset animation (called when the user interacts) */
  cancelViewReset: () => void;
}

export interface CurveState {
  curveValues: CurveValues;
  setCurveValues: (v: CurveValues) => void;
  /** set a whole new curve (preset, typed value) and bring its handles into view */
  applyCurve: (v: CurveValues) => void;
  activeHandle: HandleId | null;
  setActiveHandle: (h: HandleId | null) => void;
  hoveredHandle: HandleId | null;
  setHoveredHandle: (h: HandleId | null) => void;
}

export interface PlaygroundState {
  duration: number;
  setDuration: (s: number) => void;
  presets: Preset[];
  selectedPresetId: string | null;
  selectPreset: (id: string) => void;
  saveCustomPreset: () => void;
  commitSavePreset: (name: string) => void;
  deleteCustomPreset: (id: string) => void;
  snapToGrid: boolean;
  setSnapToGrid: (v: boolean) => void;
  snapStep: number;
  setSnapStep: (v: number) => void;
  isSaveModalOpen: boolean;
  setSaveModalOpen: (v: boolean) => void;
  isSettingsModalOpen: boolean;
  setSettingsModalOpen: (v: boolean) => void;
  isInfoModalOpen: boolean;
  setInfoModalOpen: (v: boolean) => void;
  activeColor: string;
  setActiveColor: (v: string) => void;
  themeMode: ThemeMode;
  isDarkResolved: boolean;
  setThemeMode: (mode: ThemeMode, triggerElement: HTMLElement | null) => void;
  copyFormat: CopyFormat;
  setCopyFormat: (format: CopyFormat) => void;
  noSpaces: boolean;
  setNoSpaces: (noSpaces: boolean) => void;
  customFields: { prefix: string; d1: string; d2: string; d3: string; suffix: string };
  setCustomFields: (fields: { prefix: string; d1: string; d2: string; d3: string; suffix: string }) => void;
  /** Decimal places used when copying / previewing exported values */
  precision: number;
  setPrecision: (p: number) => void;
  /** Preview loop style: play forward then backward, or always restart from the start */
  loopMode: LoopMode;
  setLoopMode: (m: LoopMode) => void;
  /** Seconds to hold at each end of the preview loop */
  loopPause: number;
  setLoopPause: (s: number) => void;
  /** Whether the click burst effect is shown */
  clickEffect: boolean;
  setClickEffect: (v: boolean) => void;
  /** Restore every setting to its default (does not touch presets) */
  resetSettings: () => void;
  customPresetCount: number;
  deleteAllCustomPresets: () => void;
}

type CustomFields = PlaygroundState['customFields'];
const EMPTY_CUSTOM_FIELDS: CustomFields = { prefix: '', d1: '', d2: '', d3: '', suffix: '' };

const ViewContext = createContext<ViewState | undefined>(undefined);
const CurveContext = createContext<CurveState | undefined>(undefined);
const PlaygroundContext = createContext<PlaygroundState | undefined>(undefined);

// ── Persistence helpers ──────────────────────

const readNumberSetting = (key: string, allowed: number[], fallback: number): number => {
  const parsed = parseFloat(storage.get(key) ?? '');
  return allowed.includes(parsed) ? parsed : fallback;
};

interface Session {
  curve: CurveValues;
  duration: number;
  presetId: string | null;
}

const isFiniteNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Restore the last working curve so a reloaded (or evicted mobile) tab picks up where you left off. */
function readSession(): Session {
  const raw = storage.getJSON<Partial<Record<keyof Session, unknown>>>(SESSION_KEY, {});
  const c = raw.curve;
  const curve: CurveValues =
    Array.isArray(c) && c.length === 4 && c.every(isFiniteNumber)
      ? [
          Math.min(1, Math.max(0, c[0])), Math.min(10, Math.max(-10, c[1])),
          Math.min(1, Math.max(0, c[2])), Math.min(10, Math.max(-10, c[3])),
        ]
      : DEFAULT_CURVE;
  const duration =
    isFiniteNumber(raw.duration) && raw.duration >= 0.1 && raw.duration <= 10 ? raw.duration : DEFAULT_DURATION;
  const presetId =
    typeof raw.presetId === 'string' ? raw.presetId : raw.presetId === null ? null : 'ease-in-out';
  return { curve, duration, presetId };
}

function readCustomFields(): CustomFields {
  const parsed = storage.getJSON<Partial<CustomFields> | null>('setting-custom-fields', null);
  if (!parsed || typeof parsed !== 'object') return EMPTY_CUSTOM_FIELDS;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  return { prefix: str(parsed.prefix), d1: str(parsed.d1), d2: str(parsed.d2), d3: str(parsed.d3), suffix: str(parsed.suffix) };
}

const COPY_FORMATS: CopyFormat[] = ['css', 'plaintext', 'float', 'space', 'array', 'custom'];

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

export const PlaygroundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session] = useState(readSession);

  // ── Curve state ────────────────────────────
  const [curveValues, setCurveValues] = useState<CurveValues>(session.curve);
  const [activeHandle, setActiveHandle] = useState<HandleId | null>(null);
  const [hoveredHandle, setHoveredHandle] = useState<HandleId | null>(null);
  const [duration, setDuration] = useState(session.duration);

  // ── Modals ─────────────────────────────────
  const [isSettingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isInfoModalOpen, setInfoModalOpen] = useState(false);
  const [isSaveModalOpen, setSaveModalOpen] = useState(false);

  // ── Settings (persisted) ───────────────────
  const { activeColor, setActiveColor } = useThemeColor('coral');

  const [copyFormat, setCopyFormatState] = useState<CopyFormat>(() => {
    const v = storage.get('setting-copy-format') as CopyFormat | null;
    return v && COPY_FORMATS.includes(v) ? v : 'css';
  });
  const setCopyFormat = useCallback((format: CopyFormat) => {
    setCopyFormatState(format);
    storage.set('setting-copy-format', format);
  }, []);

  const [noSpaces, setNoSpacesState] = useState<boolean>(() => storage.get('setting-no-spaces') === 'true');
  const setNoSpaces = useCallback((ns: boolean) => {
    setNoSpacesState(ns);
    storage.set('setting-no-spaces', String(ns));
  }, []);

  const [customFields, setCustomFieldsState] = useState<CustomFields>(readCustomFields);
  const setCustomFields = useCallback((fields: CustomFields) => {
    setCustomFieldsState(fields);
    storage.setJSON('setting-custom-fields', fields);
  }, []);

  const [precision, setPrecisionState] = useState<number>(() =>
    readNumberSetting('setting-precision', PRECISION_OPTIONS, 2));
  const setPrecision = useCallback((p: number) => {
    setPrecisionState(p);
    storage.set('setting-precision', String(p));
  }, []);

  const [loopMode, setLoopModeState] = useState<LoopMode>(() =>
    storage.get('setting-loop-mode') === 'restart' ? 'restart' : 'pingpong');
  const setLoopMode = useCallback((m: LoopMode) => {
    setLoopModeState(m);
    storage.set('setting-loop-mode', m);
  }, []);

  const [loopPause, setLoopPauseState] = useState<number>(() =>
    readNumberSetting('setting-loop-pause', LOOP_PAUSE_OPTIONS, 0.5));
  const setLoopPause = useCallback((s: number) => {
    setLoopPauseState(s);
    storage.set('setting-loop-pause', String(s));
  }, []);

  const [clickEffect, setClickEffectState] = useState<boolean>(() =>
    storage.get('setting-click-effect') !== 'false');
  const setClickEffect = useCallback((v: boolean) => {
    setClickEffectState(v);
    storage.set('setting-click-effect', String(v));
  }, []);

  const [snapToGrid, setSnapToGrid] = useState(false);
  const [snapStep, setSnapStepState] = useState<number>(() =>
    readNumberSetting('app-grid-snap-step', SNAP_STEP_OPTIONS, 0.1));
  const setSnapStep = useCallback((v: number) => {
    setSnapStepState(v);
    storage.set('app-grid-snap-step', String(v));
  }, []);

  // ── Theme (light / dark / follow system) ───
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const v = storage.get('theme-mode');
    return v === 'light' || v === 'dark' || v === 'auto' ? v : 'auto';
  });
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
      setThemeModeState(mode);
      storage.set('theme-mode', mode);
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
      flushSync(() => {
        setThemeModeState(mode);
      });
      storage.set('theme-mode', mode);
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
  }, [themeMode]);

  // Apply the resolved theme (also follows OS changes while in "auto").
  useEffect(() => {
    if (isDarkResolved) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    syncThemeColorMeta();
  }, [isDarkResolved]);

  // ── View: pan / zoom / stage frame ─────────
  // Until the user moves it, the view is derived: whatever fits `fittedCurve`
  // in the current frame. That way it follows resizes and dock folds for free.
  const [movedView, setMovedView] = useState<PanZoom | null>(null);
  const [fittedCurve, setFittedCurve] = useState<CurveValues>(session.curve);
  const [isFitting, setIsFitting] = useState(false);
  const [frame, setFrameState] = useState<Frame>(() => ({
    x: 0, y: 0, w: window.innerWidth, h: window.innerHeight,
  }));
  const setFrame = useCallback((f: Frame) => {
    setFrameState(prev =>
      prev.x === f.x && prev.y === f.y && prev.w === f.w && prev.h === f.h ? prev : f);
  }, []);

  const view = useMemo(() => movedView ?? fitView(frame, fittedCurve), [movedView, frame, fittedCurve]);
  const isMovedByUser = movedView !== null && !isFitting;
  const canResetView = useMemo(() => !sameView(view, fitView(frame, curveValues))
    && (isMovedByUser || (!isFitting && !handlesInView(frame, view, curveValues))),
  [view, frame, curveValues, isMovedByUser, isFitting]);

  // Mirrors so the callbacks below can stay stable.
  const viewRef = useRef({ view, frame, isMovedByUser, curve: curveValues });
  useEffect(() => {
    viewRef.current = { view, frame, isMovedByUser, curve: curveValues };
  }, [view, frame, isMovedByUser, curveValues]);
  const fitAnimRef = useRef<TweenHandle | null>(null);

  /** Glide to the view that fits `curve`. */
  const fitTo = useCallback((curve: CurveValues) => {
    fitAnimRef.current?.stop();
    fitAnimRef.current = null;
    const from = viewRef.current.view;
    const settle = () => {
      fitAnimRef.current = null;
      setFittedCurve(curve);
      setMovedView(null);
      setIsFitting(false);
    };
    if (sameView(from, fitView(viewRef.current.frame, curve))) return settle();
    setIsFitting(true);
    setMovedView(from);
    fitAnimRef.current = tween((p) => {
      const to = fitView(viewRef.current.frame, curve); // the frame can change on the way
      setMovedView({
        panX: from.panX + (to.panX - from.panX) * p,
        panY: from.panY + (to.panY - from.panY) * p,
        zoom: from.zoom + (to.zoom - from.zoom) * p,
      });
    }, settle);
  }, []);

  const moveView = useCallback((v: PanZoom) => setMovedView(v), []);
  const resetView = useCallback(() => fitTo(viewRef.current.curve), [fitTo]);

  const cancelViewReset = useCallback(() => {
    if (!fitAnimRef.current) return;
    fitAnimRef.current.stop();
    fitAnimRef.current = null;
    setIsFitting(false);
  }, []);

  useEffect(() => () => fitAnimRef.current?.stop(), []);

  const applyCurve = useCallback((v: CurveValues) => {
    setCurveValues(v);
    // A view the user chose stays, as long as the new handles are in it
    const { view: current, frame: f, isMovedByUser: moved } = viewRef.current;
    if (!moved || !handlesInView(f, current, v)) fitTo(v);
  }, [fitTo]);

  // ── Presets ────────────────────────────────
  const [customPresets, setCustomPresets] = useLocalStorage<Preset[]>(CUSTOM_PRESETS_KEY, []);
  const presets = useMemo(() => [...DEFAULT_PRESETS, ...customPresets], [customPresets]);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(session.presetId);

  // Latest values for stable callbacks (updated after each commit).
  const curveRef = useRef(curveValues);
  const presetsRef = useRef(presets);
  useEffect(() => { curveRef.current = curveValues; }, [curveValues]);
  useEffect(() => { presetsRef.current = presets; }, [presets]);

  const selectPreset = useCallback((id: string) => {
    setSelectedPresetId(id);
    const preset = presetsRef.current.find(p => p.id === id);
    if (preset) {
      applyCurve([
        preset.bezierValue.cp1.X, preset.bezierValue.cp1.Y,
        preset.bezierValue.cp2.X, preset.bezierValue.cp2.Y,
      ]);
    }
  }, [applyCurve]);

  const saveCustomPreset = useCallback(() => setSaveModalOpen(true), []);

  const commitSavePreset = useCallback((name: string) => {
    const title = name.trim();
    if (!title) return;
    const [x1, y1, x2, y2] = curveRef.current;
    const newPreset: Preset = {
      id: `custom-${Date.now()}`,
      title,
      bezierValue: { cp1: { X: x1, Y: y1 }, cp2: { X: x2, Y: y2 } },
      isFavorite: false,
      isLocked: false,
    };
    setCustomPresets(prev => [...prev, newPreset]);
    setSelectedPresetId(newPreset.id);
    setSaveModalOpen(false);
    haptic([10, 40, 10]);
  }, [setCustomPresets]);

  const deleteCustomPreset = useCallback((id: string) => {
    setCustomPresets(prev => prev.filter(p => p.id !== id));
    setSelectedPresetId(cur => (cur === id ? null : cur));
  }, [setCustomPresets]);

  const deleteAllCustomPresets = useCallback(() => {
    setCustomPresets([]);
  }, [setCustomPresets]);

  // Deselect the active preset as soon as the curve no longer matches it
  // (or the preset was deleted).
  useEffect(() => {
    if (!selectedPresetId) return;
    const active = presets.find(p => p.id === selectedPresetId);
    if (!active || !presetMatches(active, curveValues)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- derived reset, runs once per mismatch
      setSelectedPresetId(null);
    }
  }, [curveValues, selectedPresetId, presets]);

  const resetSettings = useCallback(() => {
    setCopyFormat('css');
    setNoSpaces(false);
    setCustomFields(EMPTY_CUSTOM_FIELDS);
    setPrecision(2);
    setLoopMode('pingpong');
    setLoopPause(0.5);
    setClickEffect(true);
    setSnapStep(0.1);
    setActiveColor('coral');
    setThemeMode('auto', null);
  }, [setCopyFormat, setNoSpaces, setCustomFields, setPrecision, setLoopMode, setLoopPause,
      setClickEffect, setSnapStep, setActiveColor, setThemeMode]);

  // ── Session persistence (debounced + flushed when the page hides) ──
  const sessionRef = useRef<Session>(session);
  useEffect(() => {
    sessionRef.current = { curve: curveValues, duration, presetId: selectedPresetId };
    const id = window.setTimeout(() => storage.setJSON(SESSION_KEY, sessionRef.current), 300);
    return () => window.clearTimeout(id);
  }, [curveValues, duration, selectedPresetId]);

  useEffect(() => {
    const flush = () => storage.setJSON(SESSION_KEY, sessionRef.current);
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // ── Preview animation engine (writes straight to preview elements) ──
  useAnimationEngine(curveValues, duration, loopMode, loopPause);

  // ── Context values (memoised so consumers only re-render on real changes) ──
  const viewValue = useMemo<ViewState>(() => ({
    panOffsetPx: view.panY,
    panOffsetXPx: view.panX,
    zoom: view.zoom,
    moveView,
    frame, setFrame,
    canResetView, resetView, cancelViewReset,
  }), [view, moveView, frame, setFrame, canResetView, resetView, cancelViewReset]);

  const curveValue = useMemo<CurveState>(() => ({
    curveValues, setCurveValues, applyCurve,
    activeHandle, setActiveHandle,
    hoveredHandle, setHoveredHandle,
  }), [curveValues, applyCurve, activeHandle, hoveredHandle]);

  const playgroundValue = useMemo<PlaygroundState>(() => ({
    duration, setDuration,
    presets, selectedPresetId, selectPreset, saveCustomPreset, commitSavePreset, deleteCustomPreset,
    snapToGrid, setSnapToGrid,
    snapStep, setSnapStep,
    isSaveModalOpen, setSaveModalOpen,
    isSettingsModalOpen, setSettingsModalOpen,
    isInfoModalOpen, setInfoModalOpen,
    activeColor, setActiveColor,
    themeMode, isDarkResolved, setThemeMode,
    copyFormat, setCopyFormat,
    noSpaces, setNoSpaces,
    customFields, setCustomFields,
    precision, setPrecision,
    loopMode, setLoopMode,
    loopPause, setLoopPause,
    clickEffect, setClickEffect,
    resetSettings,
    customPresetCount: customPresets.length,
    deleteAllCustomPresets,
  }), [
    duration, presets, selectedPresetId, selectPreset, saveCustomPreset, commitSavePreset, deleteCustomPreset,
    snapToGrid, snapStep, setSnapStep, isSaveModalOpen, isSettingsModalOpen, isInfoModalOpen,
    activeColor, setActiveColor, themeMode, isDarkResolved, setThemeMode,
    copyFormat, setCopyFormat, noSpaces, setNoSpaces, customFields, setCustomFields,
    precision, setPrecision, loopMode, setLoopMode, loopPause, setLoopPause,
    clickEffect, setClickEffect, resetSettings, customPresets.length, deleteAllCustomPresets,
  ]);

  return (
    <ViewContext.Provider value={viewValue}>
      <CurveContext.Provider value={curveValue}>
        <PlaygroundContext.Provider value={playgroundValue}>
          {children}
        </PlaygroundContext.Provider>
      </CurveContext.Provider>
    </ViewContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePlayground = (): PlaygroundState => {
  const ctx = useContext(PlaygroundContext);
  if (!ctx) throw new Error('usePlayground must be used inside <PlaygroundProvider>');
  return ctx;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCurve = (): CurveState => {
  const ctx = useContext(CurveContext);
  if (!ctx) throw new Error('useCurve must be used inside <PlaygroundProvider>');
  return ctx;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useView = (): ViewState => {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error('useView must be used inside <PlaygroundProvider>');
  return ctx;
};
