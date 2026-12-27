import React, { useCallback, useEffect, useRef } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import type { Preset } from '../../easing/presets';
import { haptic } from '../../utils/haptics';
import PresetTile from './PresetTile';
import { LibraryIcon } from './icons';

// ─────────────────────────────────────────────
//  PresetStrip – presets of the current type in the compact dock: one row that
//  scrolls sideways under the thumb, or a scrolling grid when the dock is a
//  side column. The first tile opens the library with all of them.
//  An own preset shows its delete button only once it is selected, so
//  deleting is never one stray tap away.
// ─────────────────────────────────────────────

const PresetStrip: React.FC = () => {
  const { type, presets, activePreset, selectPreset, deletePreset, setOpenWindow } = usePlayground();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrolledFor = useRef<string | null>(null);
  const activeId = activePreset?.id;

  const onSelect = useCallback((preset: Preset) => {
    selectPreset(preset);
    haptic(6);
  }, [selectPreset]);

  // Keep the selected tile in view: smoothly, except when the strip is new.
  // Only the strip scrolls (scrollIntoView could also nudge the page on iOS).
  useEffect(() => {
    const el = scrollerRef.current;
    const tile = activeId && el?.querySelector<HTMLElement>(`[data-preset-id="${CSS.escape(activeId)}"]`);
    const isNew = scrolledFor.current !== type;
    scrolledFor.current = type;
    if (!el || !tile) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = tile;
    const visible =
      x >= el.scrollLeft && x + w <= el.scrollLeft + el.clientWidth &&
      y >= el.scrollTop && y + h <= el.scrollTop + el.clientHeight;
    // Already visible? Leave the strip where the user put it.
    if (visible) return;
    el.scrollTo({
      left: x - (el.clientWidth - w) / 2,
      top: y - (el.clientHeight - h) / 2,
      behavior: isNew || reduce ? 'auto' : 'smooth',
    });
  }, [activeId, type]);

  return (
    <div className="preset-strip" key={type} ref={scrollerRef} role="list" aria-label="Presets">
      <div className="preset-tile" role="listitem">
        <button type="button" className="preset-tile__main preset-tile__main--all" onClick={() => setOpenWindow('library')}>
          <span className="preset-tile__canvas"><LibraryIcon size={24} /></span>
          <span className="preset-tile__name">All presets</span>
        </button>
      </div>
      {presets.filter((p) => p.type === type).map((preset) => (
        <PresetTile
          key={preset.id}
          preset={preset}
          active={preset === activePreset}
          onSelect={onSelect}
          onDelete={deletePreset}
        />
      ))}
    </div>
  );
};

export default PresetStrip;
