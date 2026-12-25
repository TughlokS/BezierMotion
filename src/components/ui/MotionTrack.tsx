import React from 'react';
import { useAnimTarget } from '../../hooks/useAnimTarget';

// ─────────────────────────────────────────────
//  MotionTrack – a dot running along a line with the current easing.
//  Always visible in the compact dock, so you see what a preset or a handle
//  drag does to the motion without switching panels. The line continues past
//  the two end marks, leaving room for overshoot to show.
//
//  The rail's width equals the dot's travel, so the engine moves it with
//  translateX(progress × 100%).
// ─────────────────────────────────────────────

const MotionTrack: React.FC = () => {
  const railRef = useAnimTarget<HTMLDivElement>('translate');
  return (
    <div className="motion-track" role="img" aria-label="Live preview of the easing">
      <div className="motion-track__span">
        <div className="motion-track__rail" ref={railRef}>
          <div className="motion-track__dot" />
        </div>
      </div>
    </div>
  );
};

export default MotionTrack;
