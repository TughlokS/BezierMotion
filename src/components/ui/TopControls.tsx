import React from 'react';
import { usePlayground, useView } from '../../context/PlaygroundContext';
import { HelpIcon, MagnetIcon, RecenterIcon, SlidersIcon } from './icons';

// ─────────────────────────────────────────────
//  TopControls – icon buttons for the canvas (reset view, snap) and the app
//  (help, settings). Each is exported on its own so both layouts can place
//  them where they belong; all share the .icon-btn style.
// ─────────────────────────────────────────────

/** Reset view – glows while the view is off-default; inert (no-op) otherwise. */
export const ResetViewButton: React.FC = () => {
  const { canResetView, resetView } = useView();
  return (
    <button
      type="button"
      className={`icon-btn${canResetView ? ' is-on icon-btn--glow' : ' is-idle'}`}
      aria-label="Reset view"
      aria-disabled={!canResetView}
      title={canResetView ? 'Reset view (recenter & reset zoom)' : 'View is at default'}
      onClick={resetView}
    >
      <RecenterIcon />
    </button>
  );
};

/** Compact layout: a labelled chip that only exists while the view is off-default. */
export const ResetViewChip: React.FC = () => {
  const { canResetView, resetView } = useView();
  return (
    <button
      type="button"
      className={`reset-chip${canResetView ? ' is-visible' : ''}`}
      onClick={resetView}
      inert={!canResetView}
    >
      <RecenterIcon size={16} />
      Reset view
    </button>
  );
};

/** Snap to grid – toggle. `labelled` adds the word where there's no tooltip to explain the icon. */
export const SnapButton: React.FC<{ labelled?: boolean }> = ({ labelled = false }) => {
  const { snapToGrid, setSnapToGrid, snapStep } = usePlayground();
  return (
    <button
      type="button"
      className={`icon-btn${labelled ? ' icon-btn--labelled' : ''}${snapToGrid ? ' is-on' : ''}`}
      aria-label="Snap to grid"
      aria-pressed={snapToGrid}
      title={`Snap to grid (${snapStep} units)`}
      onClick={() => setSnapToGrid(!snapToGrid)}
    >
      <MagnetIcon />
      {labelled && <span className="icon-btn__text">Snap</span>}
    </button>
  );
};

export const InfoButton: React.FC = () => {
  const { setInfoModalOpen } = usePlayground();
  return (
    <button type="button" className="icon-btn" aria-label="How it works" title="How it works" onClick={() => setInfoModalOpen(true)}>
      <HelpIcon />
    </button>
  );
};

export const SettingsButton: React.FC = () => {
  const { setSettingsModalOpen } = usePlayground();
  return (
    <button type="button" className="icon-btn" aria-label="Settings" title="Settings" onClick={() => setSettingsModalOpen(true)}>
      <SlidersIcon />
    </button>
  );
};
