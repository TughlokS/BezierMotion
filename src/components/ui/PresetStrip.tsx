import React, { useCallback, useEffect, useRef } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { haptic } from '../../utils/haptics';
import PresetTile from './PresetTile';

// ─────────────────────────────────────────────
//  PresetStrip – presets in the compact dock: one row that scrolls sideways
//  under the thumb, or a scrolling grid when the dock is a side column.
//  A custom preset shows its delete button only once it is selected, so
//  deleting is never one stray tap away.
// ─────────────────────────────────────────────

const PresetStrip: React.FC = () => {
  const { presets, selectedPresetId, selectPreset, deleteCustomPreset } = usePlayground();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);

  const onSelect = useCallback((id: string) => {
    selectPreset(id);
    haptic(6);
  }, [selectPreset]);

  const onDelete = useCallback((id: string) => {
    deleteCustomPreset(id);
    haptic([8, 30, 8]);
  }, [deleteCustomPreset]);

  // Keep the selected tile in view: instantly on first show, smoothly after.
  // Only the strip scrolls (scrollIntoView could also nudge the page on iOS).
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !selectedPresetId) return;
    const tile = el.querySelector<HTMLElement>(`[data-preset-id="${CSS.escape(selectedPresetId)}"]`);
    if (!tile) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = firstScroll.current || reduce ? 'auto' : 'smooth';
    firstScroll.current = false;

    const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = tile;
    const visible =
      x >= el.scrollLeft && x + w <= el.scrollLeft + el.clientWidth &&
      y >= el.scrollTop && y + h <= el.scrollTop + el.clientHeight;
    // Already visible? Leave the strip where the user put it.
    if (!visible) el.scrollTo({ left: x - (el.clientWidth - w) / 2, top: y - (el.clientHeight - h) / 2, behavior });
  }, [selectedPresetId, presets]);

  return (
    <div className="preset-strip" ref={scrollerRef} role="list" aria-label="Presets">
      {presets.map((preset) => (
        <PresetTile
          key={preset.id}
          preset={preset}
          active={preset.id === selectedPresetId}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};

export default PresetStrip;
