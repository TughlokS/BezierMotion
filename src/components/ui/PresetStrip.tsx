import React, { useCallback, useEffect, useRef } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import type { Preset } from '../../context/PlaygroundContext';
import { MiniCurveIcon, TrashIcon } from './PresetsPanel';
import { presetValueString } from '../../utils/formatBezier';
import { haptic } from '../../utils/haptics';

// ─────────────────────────────────────────────
//  PresetStrip – presets for the compact (phone / tablet) dock.
//
//  Chips flow in a horizontally scrolling grid (2–3 rows, depending on the
//  dock height) in portrait, and in a vertically scrolling 2-column grid when
//  the dock sits beside the canvas in landscape. Every chip is a ≥48 px tap
//  target. A custom preset shows its delete button once it is selected, so a
//  destructive action never sits one stray tap away.
// ─────────────────────────────────────────────

interface ChipProps {
  preset: Preset;
  active: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

const PresetChip: React.FC<ChipProps> = React.memo(({ preset, active, onSelect, onDelete }) => {
  const { cp1, cp2 } = preset.bezierValue;
  const canDelete = active && !preset.isLocked;
  return (
    <div
      className={`preset-chip${active ? ' is-active' : ''}${canDelete ? ' has-delete' : ''}`}
      data-preset-id={preset.id}
      role="listitem"
    >
      <button
        type="button"
        className="preset-chip__main"
        onClick={() => onSelect(preset.id)}
        aria-pressed={active}
        aria-label={`${preset.title}, ${presetValueString(preset)}`}
      >
        <MiniCurveIcon cp1={cp1} cp2={cp2} />
        <span className="preset-chip__text" aria-hidden="true">
          <span className="preset-chip__name">{preset.title}</span>
          <span className="preset-chip__values">{presetValueString(preset)}</span>
        </span>
      </button>
      {canDelete && (
        <button
          type="button"
          className="preset-chip__delete"
          onClick={() => onDelete(preset.id)}
          aria-label={`Delete preset ${preset.title}`}
          title="Delete preset"
        >
          <TrashIcon size={15} />
        </button>
      )}
    </div>
  );
});
PresetChip.displayName = 'PresetChip';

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

  // Keep the selected chip fully in view – instantly on first show, smoothly
  // after. The target is a whole column (or row) boundary, i.e. a scroll-snap
  // point, with the previous column still visible for context when it fits.
  // Only the strip scrolls (scrollIntoView could also nudge the page on iOS).
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !selectedPresetId) return;
    const chip = scroller.querySelector<HTMLElement>(`[data-preset-id="${CSS.escape(selectedPresetId)}"]`);
    if (!chip) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = firstScroll.current || reduce ? 'auto' : 'smooth';
    firstScroll.current = false;

    const style = getComputedStyle(scroller);
    const horizontal = style.gridAutoFlow.startsWith('column');
    const gap = parseFloat(horizontal ? style.columnGap : style.rowGap) || 0;
    const pad = parseFloat(horizontal ? style.paddingLeft : style.paddingTop) || 0;
    const size = horizontal ? chip.offsetWidth : chip.offsetHeight;
    const offset = horizontal ? chip.offsetLeft : chip.offsetTop;
    const viewport = horizontal ? scroller.clientWidth : scroller.clientHeight;
    const current = horizontal ? scroller.scrollLeft : scroller.scrollTop;

    // Already fully visible? Leave the strip where the user put it.
    if (offset >= current && offset + size <= current + viewport) return;

    const step = size + gap;
    const index = Math.round((offset - pad) / step);
    const withPrevious = index > 0 && pad + step + size <= viewport;
    const target = (withPrevious ? index - 1 : index) * step;
    const max = horizontal ? scroller.scrollWidth - viewport : scroller.scrollHeight - viewport;
    const value = Math.max(0, Math.min(max, target));
    scroller.scrollTo(horizontal ? { left: value, behavior } : { top: value, behavior });
  }, [selectedPresetId, presets]);

  return (
    <div className="preset-strip" ref={scrollerRef} role="list" aria-label="Presets">
      {presets.map((preset) => (
        <PresetChip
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
