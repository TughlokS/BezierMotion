import React from 'react';
import DurationControl from './DurationControl';
import { OpacityPreview, PositionPreview, ScalePreview } from './MotionPreviews';

/** Wide layout: duration and all three previews in one card. */
const MotionPanel: React.FC = () => (
  <div className="motion-panel">
    <h2 className="panel-title">Motion</h2>
    <DurationControl />
    <PositionPreview />
    <ScalePreview />
    <OpacityPreview />
  </div>
);

export default MotionPanel;
