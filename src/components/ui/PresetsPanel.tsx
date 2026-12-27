import React, { useEffect, useRef } from 'react';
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
  const activeId = activePreset?.id;

  // Bring the selected preset into view, e.g. a new one at the end of the list
  useEffect(() => {
    if (!activeId) return;
    listRef.current
      ?.querySelector(`[data-preset-id="${CSS.escape(activeId)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  return (
    <div className="presets-panel" onContextMenu={(e) => e.preventDefault()}>
      <h2 className="panel-title">Presets</h2>
      <div className="presets-panel__list" key={type} ref={listRef} role="list" aria-label="Presets">
        {presets.filter((p) => p.type === type).map((preset) => (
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
