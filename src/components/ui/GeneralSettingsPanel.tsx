import React, { useEffect, useState } from 'react';
import { LOOP_PAUSE_OPTIONS } from '../../constants';
import { usePlayground } from '../../context/PlaygroundContext';
import type { LoopMode } from '../../context/useSettings';
import Checkbox from './Checkbox';
import ExportSettings from './ExportSettings';
import SegmentedControl from './SegmentedControl';
import { SettingsRow } from './SettingsRow';
import SnapStepSlider from './SnapStepSlider';

const LOOP_MODES: { value: LoopMode; label: string }[] = [
  { value: 'pingpong', label: 'Back & Forth' },
  { value: 'restart', label: 'Restart' },
];
const LOOP_PAUSES = LOOP_PAUSE_OPTIONS.map((s) => ({ value: s, label: `${s}s` }));

// Two-step destructive button: first click arms it, second click confirms.
// Disarms itself after a few seconds so a stray click never lingers.
const ConfirmButton: React.FC<{ label: string; confirmLabel: string; disabled?: boolean; onConfirm: () => void }> = ({
  label, confirmLabel, disabled, onConfirm,
}) => {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={`settings-danger-btn ${armed ? 'is-armed' : ''}`}
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
};

export const GeneralSettingsPanel: React.FC = () => {
  const {
    loopMode, setLoopMode, loopPause, setLoopPause, clickEffect, setClickEffect,
    resetSettings, ownPresetCount, deleteOwnPresets,
  } = usePlayground();

  return (
    <>
      <div className="window__group">
        <h2 className="window__group-title">Grid</h2>
        <SettingsRow title="Grid Snapping Steps" description="How far apart the snap points are. Used by curves.">
          <SnapStepSlider />
        </SettingsRow>
      </div>

      <div className="window__group">
        <h2 className="window__group-title">Animation</h2>
        <SettingsRow title="Loop Style" description="How the preview repeats after each pass.">
          <SegmentedControl label="Loop Style" options={LOOP_MODES} value={loopMode} onChange={setLoopMode} />
        </SettingsRow>
        <SettingsRow title="Loop Pause" description="How long the preview holds at each end.">
          <SegmentedControl label="Loop Pause" options={LOOP_PAUSES} value={loopPause} onChange={setLoopPause} />
        </SettingsRow>
      </div>

      <div className="window__group">
        <h2 className="window__group-title">Export</h2>
        <ExportSettings />
      </div>

      <div className="window__group">
        <h2 className="window__group-title">Interface</h2>
        <SettingsRow title="Click Effect" description="Show a small burst wherever you click.">
          <Checkbox label="Click Effect" checked={clickEffect} onChange={setClickEffect} />
        </SettingsRow>
      </div>

      <div className="window__group">
        <h2 className="window__group-title">Data</h2>
        <SettingsRow title="Your Presets" description={`Delete every preset you've saved (${ownPresetCount}). Built-in presets stay.`}>
          <ConfirmButton label="Delete All" confirmLabel="Click to confirm" disabled={ownPresetCount === 0} onConfirm={deleteOwnPresets} />
        </SettingsRow>
        <SettingsRow title="Reset Settings" description="Restore every setting to its default. Your presets are kept.">
          <ConfirmButton label="Reset" confirmLabel="Click to confirm" onConfirm={resetSettings} />
        </SettingsRow>
      </div>
    </>
  );
};
