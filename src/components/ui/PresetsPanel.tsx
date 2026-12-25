import React, { useEffect, useRef } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import PresetTile from './PresetTile';

// ─────────────────────────────────────────────
//  PresetsPanel – wide layout: every preset as a two-column grid of curves.
// ─────────────────────────────────────────────

const PresetsPanel: React.FC = () => {
  const { presets, selectedPresetId, selectPreset, deleteCustomPreset } = usePlayground();
  const listRef = useRef<HTMLDivElement>(null);

  // A newly saved preset lands at the end of the list: bring it into view.
  useEffect(() => {
    if (!selectedPresetId) return;
    listRef.current
      ?.querySelector(`[data-preset-id="${CSS.escape(selectedPresetId)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selectedPresetId, presets]);

  return (
    <div className="presets-panel" onContextMenu={(e) => e.preventDefault()}>
      <h2 className="panel-title">Presets</h2>
      <div className="presets-panel__list" ref={listRef} role="list" aria-label="Presets">
        {presets.map((preset) => (
          <PresetTile
            key={preset.id}
            preset={preset}
            active={selectedPresetId === preset.id}
            onSelect={selectPreset}
            onDelete={deleteCustomPreset}
          />
        ))}
      </div>
    </div>
  );
};

export default PresetsPanel;
