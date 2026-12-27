import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import PresetTile from './PresetTile';
import { LibraryIcon } from './icons';

// ─────────────────────────────────────────────
//  PresetsPanel – wide layout: the presets of the current type as a two-column
//  grid, and the way to all the others.
// ─────────────────────────────────────────────

const PresetsPanel: React.FC = () => {
  const { type, presets, activePreset, selectPreset, deletePreset, setOpenWindow } = usePlayground();
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef(0);
  const activeId = activePreset?.id;
  const shown = presets.filter((p) => p.type === type);

  // The panel is centered, so a longer or shorter list moves both its ends:
  // glide there instead of jumping
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const from = heightRef.current;
    const to = panel.offsetHeight;
    heightRef.current = to;
    if (!from || from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glide = panel.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    );
    return () => {
      heightRef.current = panel.offsetHeight; // interrupted: go on from here
      glide.cancel();
    };
  }, [type, shown.length]);

  // Bring the selected preset into view, e.g. a new one at the end of the list
  useEffect(() => {
    if (!activeId) return;
    listRef.current
      ?.querySelector(`[data-preset-id="${CSS.escape(activeId)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  return (
    <div className="presets-panel" ref={panelRef} onContextMenu={(e) => e.preventDefault()}>
      <h2 className="panel-title">Presets</h2>
      <div className="presets-panel__list" key={type} ref={listRef} role="list" aria-label="Presets">
        {shown.map((preset) => (
          <PresetTile
            key={preset.id}
            preset={preset}
            active={preset === activePreset}
            onSelect={selectPreset}
            onDelete={deletePreset}
          />
        ))}
      </div>
      <button type="button" className="presets-panel__all" onClick={() => setOpenWindow('library')}>
        <LibraryIcon size={18} />
        All presets
      </button>
    </div>
  );
};

export default PresetsPanel;
