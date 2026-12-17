import React from 'react';
import { useAnimTarget } from '../../hooks/useAnimTarget';

// ─────────────────────────────────────────────
//  ScalePanel – circle that grows/shrinks with the curve.
//  Animated with transform: scale() (compositor only) instead of
//  width/height, which used to trigger layout every frame.
// ─────────────────────────────────────────────

const ScaleIcon: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
);

const ScalePanel: React.FC = () => {
  // Overshoot curves let the circle grow beyond the box (clipped by overflow:hidden)
  const circleRef = useAnimTarget<HTMLDivElement>('scale');
  return (
    <div className="anim-panel" id="scale-panel">
      <div className="anim-panel__header">
        <span className="anim-panel__label">SCALE</span>
        <span className="anim-panel__icon"><ScaleIcon /></span>
      </div>
      <div className="anim-panel__body">
        <div className="scale-box" aria-label="Scale animation preview" role="img">
          <div className="scale-box__circle" ref={circleRef} />
        </div>
      </div>
    </div>
  );
};

export default ScalePanel;
