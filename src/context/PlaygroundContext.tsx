import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { EASINGS } from '../easing';
import type { Easing, EasingType, Point, Values } from '../easing';
import { presetMatches } from '../easing/presets';
import type { Preset } from '../easing/presets';
import { useAnimationEngine } from '../hooks/useAnimationEngine';
import { haptic } from '../utils/haptics';
import { useCanvasView } from './useCanvasView';
import type { ViewState } from './useCanvasView';
import { useEasingState } from './useEasingState';
import type { Session } from './useEasingState';
import { usePresets } from './usePresets';
import { useSettings } from './useSettings';
import type { SettingsState } from './useSettings';

// ─────────────────────────────────────────────
//  Playground state, split by update frequency
//
//  • ViewContext  – pan / zoom / stage frame. Changes every frame while
//                   panning, pinching or resetting the view.
//  • EasingContext – the values being edited + which handle is active.
//                   Changes every frame while dragging a handle.
//  • PlaygroundContext – everything else (type, presets, settings, windows,
//                   theme, duration). Changes rarely.
//
//  Components subscribe only to what they render, so dragging a handle
//  never re-renders the presets list, settings, toolbars, etc.
// ─────────────────────────────────────────────

/** Used while the user is changing it. */
export interface EasingEditState {
  easing: Easing;
  values: Values;
  /** What every type was left at */
  states: Session['states'];
  /** The draggable points, on the canvas */
  handles: Point[];
  setValues: (v: Values) => void;
  /** set values that may put a handle out of view (typed ones): the view follows */
  applyValues: (v: Values) => void;
  /** after letting go of the canvas: the view follows if a handle is out of reach */
  keepHandlesInReach: () => void;
  activeHandle: number | null;
  setActiveHandle: (h: number | null) => void;
  hoveredHandle: number | null;
  setHoveredHandle: (h: number | null) => void;
}

export type WindowName = 'save' | 'settings' | 'info' | 'library';

/** A short message with a way back. */
export interface Notice {
  id: number;
  text: string;
  undo: () => void;
  /** Hide it once anything else was changed after it */
  session?: Session;
}

export interface PlaygroundState extends SettingsState {
  type: EasingType;
  setType: (type: EasingType) => void;
  duration: number;
  setDuration: (s: number) => void;
  presets: readonly Preset[];
  /** The preset the canvas shows right now, if any */
  activePreset: Preset | null;
  selectPreset: (preset: Preset) => void;
  /** Select, close the library, and offer the way back */
  pickFromLibrary: (preset: Preset) => void;
  savePreset: (title: string) => void;
  deletePreset: (preset: Preset) => void;
  ownPresetCount: number;
  deleteOwnPresets: () => void;
  openWindow: WindowName | null;
  setOpenWindow: (name: WindowName | null) => void;
  notice: Notice | null;
  dismissNotice: () => void;
}

const ViewContext = createContext<ViewState | undefined>(undefined);
const EasingContext = createContext<EasingEditState | undefined>(undefined);
const PlaygroundContext = createContext<PlaygroundState | undefined>(undefined);

export const PlaygroundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const settings = useSettings();
  const { session, latest, restore, setType: showType, setValues, setDuration, loadPreset } = useEasingState();
  const { type } = session;
  const { values, duration, presetId } = session.states[type];
  const easing = EASINGS[type];

  const handles = useMemo(() => easing.handles(values), [easing, values]);
  const { view, bringIntoView, keepInReach } = useCanvasView(handles);
  const [activeHandle, setActiveHandle] = useState<number | null>(null);
  const [hoveredHandle, setHoveredHandle] = useState<number | null>(null);
  const [openWindow, setOpenWindow] = useState<WindowName | null>(null);

  // Preview (writes straight to the preview elements, without rendering)
  const ease = useMemo(() => easing.solve(values), [easing, values]);
  useAnimationEngine(ease, duration, settings.loopMode, settings.loopPause);

  const latestHandles = useCallback(() => {
    const { type: t, states } = latest.current;
    return EASINGS[t].handles(states[t].values);
  }, [latest]);
  /** After values that didn't come from dragging: make sure the handles can be reached. */
  const showHandles = useCallback(() => bringIntoView(latestHandles()), [bringIntoView, latestHandles]);
  const keepHandlesInReach = useCallback(() => keepInReach(latestHandles()), [keepInReach, latestHandles]);

  const applyValues = useCallback((next: Values) => {
    setValues(next);
    showHandles();
  }, [setValues, showHandles]);

  const setType = useCallback((next: EasingType) => {
    showType(next);
    showHandles();
  }, [showType, showHandles]);

  // ── Notice ─────────────────────────────────
  const [lastNotice, setNotice] = useState<Notice | null>(null);
  const notice = lastNotice && (!lastNotice.session || lastNotice.session === session) ? lastNotice : null;
  const dismissNotice = useCallback(() => setNotice(null), []);

  // ── Presets ────────────────────────────────
  const { presets, ownCount, addPreset, keepPresets } = usePresets();
  const activePreset = useMemo(() => {
    const matching = presets.filter((p) => presetMatches(p, type, values));
    return matching.find((p) => p.id === presetId) ?? matching[0] ?? null;
  }, [presets, type, values, presetId]);

  const selectPreset = useCallback((preset: Preset) => {
    loadPreset(preset);
    showHandles();
  }, [loadPreset, showHandles]);

  const pickFromLibrary = useCallback((preset: Preset) => {
    const before = latest.current;
    selectPreset(preset);
    setOpenWindow(null);
    setNotice({
      id: Date.now(),
      text: `${preset.title} loaded`,
      undo: () => {
        restore(before);
        showHandles();
      },
      session: latest.current,
    });
  }, [latest, selectPreset, restore, showHandles]);

  const savePreset = useCallback((title: string) => {
    const current = latest.current;
    loadPreset(addPreset(title, current.type, current.states[current.type].values));
    setOpenWindow(null);
    setNotice(null); // its undo knows nothing about the new preset
    haptic([10, 40, 10]);
  }, [latest, addPreset, loadPreset]);

  const deletePreset = useCallback((preset: Preset) => {
    const undo = keepPresets((p) => p !== preset);
    setNotice({ id: Date.now(), text: `${preset.title} deleted`, undo });
    haptic([8, 30, 8]);
  }, [keepPresets]);

  const deleteOwnPresets = useCallback(() => {
    const undo = keepPresets(() => false);
    setNotice({ id: Date.now(), text: 'Your presets were deleted', undo });
  }, [keepPresets]);

  // ── Context values (memoised so consumers only re-render on real changes) ──
  const easingValue = useMemo<EasingEditState>(() => ({
    easing, values, states: session.states, handles, setValues, applyValues, keepHandlesInReach,
    activeHandle, setActiveHandle, hoveredHandle, setHoveredHandle,
  }), [easing, values, session.states, handles, setValues, applyValues, keepHandlesInReach, activeHandle, hoveredHandle]);

  const playgroundValue = useMemo<PlaygroundState>(() => ({
    ...settings,
    type, setType, duration, setDuration,
    presets, activePreset, selectPreset, pickFromLibrary, savePreset, deletePreset,
    ownPresetCount: ownCount, deleteOwnPresets,
    openWindow, setOpenWindow, notice, dismissNotice,
  }), [
    settings, type, setType, duration, setDuration,
    presets, activePreset, selectPreset, pickFromLibrary, savePreset, deletePreset,
    ownCount, deleteOwnPresets, openWindow, notice, dismissNotice,
  ]);

  return (
    <ViewContext.Provider value={view}>
      <EasingContext.Provider value={easingValue}>
        <PlaygroundContext.Provider value={playgroundValue}>
          {children}
        </PlaygroundContext.Provider>
      </EasingContext.Provider>
    </ViewContext.Provider>
  );
};

/* eslint-disable react-refresh/only-export-components -- the hooks belong with their contexts */
function useRequired<T>(context: React.Context<T | undefined>): T {
  const value = useContext(context);
  if (!value) throw new Error('This hook must be used inside <PlaygroundProvider>');
  return value;
}

export const usePlayground = () => useRequired(PlaygroundContext);
export const useEasing = () => useRequired(EasingContext);
export const useView = () => useRequired(ViewContext);
