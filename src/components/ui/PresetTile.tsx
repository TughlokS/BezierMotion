import React from 'react';
import { describeValues } from '../../easing';
import type { Preset } from '../../easing/presets';
import PresetCanvas from './PresetCanvas';
import { TrashIcon } from './icons';

// ─────────────────────────────────────────────
//  PresetTile – a card with a miniature of the editor canvas and the preset's
//  name as its caption. Hovering or selecting it shows the handles. Shared by
//  the wide panel (grid), the compact dock (strip) and the library.
// ─────────────────────────────────────────────

interface Props {
  preset: Preset;
  active: boolean;
  onSelect: (preset: Preset) => void;
  onDelete: (preset: Preset) => void;
}

const PresetTile: React.FC<Props> = React.memo(({ preset, active, onSelect, onDelete }) => {
  const values = describeValues(preset.type, preset.values);
  return (
    <div className={`preset-tile${active ? ' is-active' : ''}`} data-preset-id={preset.id} role="listitem">
      <button
        type="button"
        className="preset-tile__main"
        onClick={() => onSelect(preset)}
        aria-pressed={active}
        aria-label={`${preset.title}, ${values}`}
        title={`${preset.title}: ${values}`}
      >
        <span className="preset-tile__canvas mini-canvas">
          <PresetCanvas type={preset.type} values={preset.values} />
        </span>
        <span className="preset-tile__name">{preset.title}</span>
      </button>
      {!preset.isLocked && (
        <button
          type="button"
          className="preset-tile__delete"
          onClick={() => onDelete(preset)}
          aria-label={`Delete preset ${preset.title}`}
          title="Delete preset"
        >
          <TrashIcon size={14} />
        </button>
      )}
    </div>
  );
});
PresetTile.displayName = 'PresetTile';

export default PresetTile;
