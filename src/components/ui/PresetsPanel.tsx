import React, { useRef, useEffect, useState, useCallback } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import type { BezierCP, Preset } from '../../context/PlaygroundContext';
import { presetValueString } from '../../utils/formatBezier';

// ─────────────────────────────────────────────
//  PresetsPanel – left floating panel (wide layout)
// ─────────────────────────────────────────────

// ── Mini curve icon ────────────────────────────
const PAD = 0.1;
const BASE_STROKE = 0.13;

/**
 * Exact vertical bounds of the unit cubic bezier (0,0)→(1,1).
 * y'(t) is a quadratic, so the extrema are its roots in (0,1) – solved in
 * closed form instead of sampling the curve 80 times per icon per render.
 */
const getCurveYBounds = (cp1: BezierCP, cp2: BezierCP): { minY: number; maxY: number } => {
  const y1 = cp1.Y;
  const y2 = cp2.Y;
  let minY = 0;
  let maxY = 1;
  const yAt = (t: number) => {
    const mt = 1 - t;
    return 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t;
  };
  const consider = (t: number) => {
    if (t > 0 && t < 1) {
      const y = yAt(t);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  };
  // y'(t)/3 = A t² + B t + C
  const a = y1, b = y2 - y1, c = 1 - y2;
  const A = a - 2 * b + c;
  const B = 2 * (b - a);
  const C = a;
  if (Math.abs(A) < 1e-12) {
    if (Math.abs(B) > 1e-12) consider(-C / B);
  } else {
    const disc = B * B - 4 * A * C;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      consider((-B + sq) / (2 * A));
      consider((-B - sq) / (2 * A));
    }
  }
  return { minY, maxY };
};

export const MiniCurveIcon: React.FC<{ cp1: BezierCP; cp2: BezierCP; className?: string }> = React.memo(({
  cp1, cp2, className = ''
}) => {
  const { minY: minBY, maxY: maxBY } = getCurveYBounds(cp1, cp2);
  const rangeY = maxBY - minBY;

  const vbLeft   = -PAD;
  const vbTop    = (1 - maxBY) - PAD;
  const vbWidth  = 1 + 2 * PAD;
  const vbHeight = rangeY + 2 * PAD;

  const baseHeight = 1 + 2 * PAD;
  const strokeWidth = BASE_STROKE * (vbHeight / baseHeight);

  const path = `M 0 1 C ${cp1.X} ${1 - cp1.Y} ${cp2.X} ${1 - cp2.Y} 1 0`;
  const viewBox = `${vbLeft} ${vbTop} ${vbWidth} ${vbHeight}`;

  return (
    <svg
      className={`preset-icon ${className}`}
      viewBox={viewBox}
      overflow="visible"
      aria-hidden="true"
    >
      <path
        d={path}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Hollow anchor points */}
      <circle cx="0" cy="1" r={strokeWidth} fill="var(--color-bg-base)" stroke="currentColor" strokeWidth={strokeWidth} />
      <circle cx="1" cy="0" r={strokeWidth} fill="var(--color-bg-base)" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
});
MiniCurveIcon.displayName = 'MiniCurveIcon';

export const TrashIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

// ── Preset Item ────────────────────────────────
// Memoised: selecting a preset re-renders only the two rows whose
// `active` flag changed, not the whole list.
const PresetItemRow: React.FC<{
  preset: Preset;
  active: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  registerItem: (id: string, el: HTMLButtonElement | null) => void;
}> = React.memo(({ preset, active, onSelect, onDelete, registerItem }) => {
  const { cp1, cp2 } = preset.bezierValue;
  const { id } = preset;
  const itemRef = useCallback((el: HTMLButtonElement | null) => registerItem(id, el), [id, registerItem]);

  return (
    <div className="preset-item-wrapper">
      <button
        type="button"
        ref={itemRef}
        className={`preset-item ${active ? 'preset-item--active' : ''}`}
        onClick={() => onSelect(id)}
        aria-pressed={active}
      >
        <MiniCurveIcon cp1={cp1} cp2={cp2} />
        <span className="preset-item__text">
          <span className="preset-item__name">{preset.title}</span>
          <span className="preset-item__values">{presetValueString(preset)}</span>
        </span>
      </button>
      {!preset.isLocked && (
        <button
          type="button"
          className="preset-item__delete-btn"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(id);
          }}
          aria-label={`Delete preset ${preset.title}`}
          title="Delete preset"
        >
          <TrashIcon />
        </button>
      )}
    </div>
  );
});
PresetItemRow.displayName = 'PresetItemRow';

// ── Panel ──────────────────────────────────────
const PresetsPanel: React.FC = () => {
  const { presets, selectedPresetId, selectPreset, deleteCustomPreset } = usePlayground();

  // Refs for the list container and each item button
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const registerItem = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  }, []);

  // Sliding pill state: top offset + height (relative to list container)
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
  const [pillReady, setPillReady] = useState(false);

  useEffect(() => {
    if (!selectedPresetId) {
      setPill(null);
      return;
    }
    const listEl = listRef.current;
    const itemEl = itemRefs.current.get(selectedPresetId);
    if (!listEl || !itemEl) return;

    // Position relative to the list's content box (accounting for scroll);
    // rects keep sub-pixel precision so the pill lines up exactly.
    const listRect = listEl.getBoundingClientRect();
    const itemRect = itemEl.getBoundingClientRect();
    setPill({ top: itemRect.top - listRect.top + listEl.scrollTop, height: itemRect.height });
    // On first mount show it instantly (no transition), then enable sliding
    const id = requestAnimationFrame(() => setPillReady(true));
    return () => cancelAnimationFrame(id);
  }, [selectedPresetId, presets]);

  return (
    <div className="presets-panel" onContextMenu={(e) => e.preventDefault()}>
      <div className="presets-panel__header">
        <span className="presets-panel__title">PRESETS</span>
      </div>

      <div className="presets-panel__list" ref={listRef}>
        {/* Sliding pill indicator */}
        {pill && (
          <div
            className="presets-panel__pill"
            style={{
              top: pill.top,
              height: pill.height,
              transition: pillReady ? 'top 0.35s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
            }}
          />
        )}

        {presets.map((preset) => (
          <PresetItemRow
            key={preset.id}
            preset={preset}
            active={selectedPresetId === preset.id}
            onSelect={selectPreset}
            onDelete={deleteCustomPreset}
            registerItem={registerItem}
          />
        ))}
      </div>
    </div>
  );
};

export default PresetsPanel;
