import React from 'react';
import { usePlayground, useView } from '../../context/PlaygroundContext';
import { EASINGS } from '../../easing';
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

/** Snap to grid – toggle. Off for types whose handle doesn't sit on the grid. */
export const SnapButton: React.FC = () => {
  const { type, snapToGrid, setSnapToGrid, snapStep } = usePlayground();
  const { snaps, label } = EASINGS[type];
  return (
    <button
      type="button"
      className={`icon-btn${snapToGrid && snaps ? ' is-on' : ''}`}
      aria-label="Snap to grid"
      aria-pressed={snapToGrid && snaps}
      disabled={!snaps}
      title={snaps ? `Snap to grid (${snapStep} units)` : `Snap to grid (not for ${label})`}
      onClick={() => setSnapToGrid(!snapToGrid)}
    >
      <MagnetIcon />
    </button>
  );
};

export const InfoButton: React.FC = () => {
  const { setOpenWindow } = usePlayground();
  return (
    <button type="button" className="icon-btn" aria-label="How it works" title="How it works" onClick={() => setOpenWindow('info')}>
      <HelpIcon />
    </button>
  );
};

export const SettingsButton: React.FC = () => {
  const { setOpenWindow } = usePlayground();
  return (
    <button type="button" className="icon-btn" aria-label="Settings" title="Settings" onClick={() => setOpenWindow('settings')}>
      <SlidersIcon />
    </button>
  );
};
