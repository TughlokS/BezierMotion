import React from 'react';
import type { Preset } from '../../context/PlaygroundContext';
import { presetValueString } from '../../utils/formatBezier';
import PresetCanvas from './PresetCanvas';
import { TrashIcon } from './icons';

// ─────────────────────────────────────────────
//  PresetTile – a card with a miniature of the editor canvas and the preset's
//  name as its caption. Hovering or selecting it shows the handles. Shared by
//  the wide panel (grid) and the compact dock (strip).
// ─────────────────────────────────────────────

interface Props {
  preset: Preset;
  active: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

const PresetTile: React.FC<Props> = React.memo(({ preset, active, onSelect, onDelete }) => (
  <div className={`preset-tile${active ? ' is-active' : ''}`} data-preset-id={preset.id} role="listitem">
    <button
      type="button"
      className="preset-tile__main"
      onClick={() => onSelect(preset.id)}
      aria-pressed={active}
      aria-label={`${preset.title}, ${presetValueString(preset)}`}
      title={`${preset.title}: ${presetValueString(preset)}`}
    >
      <span className="preset-tile__canvas mini-canvas">
        <PresetCanvas cp1={preset.bezierValue.cp1} cp2={preset.bezierValue.cp2} />
      </span>
      <span className="preset-tile__name">{preset.title}</span>
    </button>
    {!preset.isLocked && (
      <button
        type="button"
        className="preset-tile__delete"
        onClick={() => onDelete(preset.id)}
        aria-label={`Delete preset ${preset.title}`}
        title="Delete preset"
      >
        <TrashIcon size={14} />
      </button>
    )}
  </div>
));
PresetTile.displayName = 'PresetTile';

export default PresetTile;
