import React from 'react';
import { useAnimTarget } from '../../hooks/useAnimTarget';

// ─────────────────────────────────────────────
//  TranslatePanel – pill sliding along a track.
//  The rail's width equals the pill's travel distance, so the engine can
//  move it with a GPU-only translateX(progress × 100%) – no layout work.
// ─────────────────────────────────────────────

const TrendIcon: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

const TranslatePanel: React.FC = () => {
  const railRef = useAnimTarget<HTMLDivElement>('translate');
  return (
    <div className="anim-panel" id="translate-panel">
      <div className="anim-panel__header">
        <span className="anim-panel__label">TRANSLATE X</span>
        <span className="anim-panel__icon"><TrendIcon /></span>
      </div>
      <div className="anim-panel__body">
        <div className="translate-track" aria-label="Translate animation preview" role="img">
          <div className="translate-track__rail" ref={railRef}>
            <div className="translate-track__indicator" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TranslatePanel;
