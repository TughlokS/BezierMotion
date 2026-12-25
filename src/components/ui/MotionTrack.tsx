import React from 'react';
import { useAnimTarget } from '../../hooks/useAnimTarget';

// ─────────────────────────────────────────────
//  MotionTrack – a bar running along a ruler with the current easing.
//  Always visible in the compact dock, so you see what a preset or a handle
//  drag does to the motion without switching panels. The ruler continues past
//  the tall start and end ticks, leaving room for overshoot to show.
//
//  The rail's width equals the bar's travel, so the engine moves it with
//  translateX(progress × 100%).
// ─────────────────────────────────────────────

// One tick per tenth of the travel, from -0.3 to 1.3
const TICKS = Array.from({ length: 17 }, (_, i) => i - 3);

const tickClass = (tenth: number) => {
  if (tenth === 0 || tenth === 10) return 'motion-track__tick is-end';
  return tenth === 5 ? 'motion-track__tick is-middle' : 'motion-track__tick';
};

const MotionTrack: React.FC = () => {
  const railRef = useAnimTarget<HTMLDivElement>('translate');
  return (
    <div className="motion-track" role="img" aria-label="Live preview of the easing">
      <div className="motion-track__span">
        {TICKS.map((tenth) => (
          <span key={tenth} className={tickClass(tenth)} style={{ left: `${tenth * 10}%` }} />
        ))}
        <div className="motion-track__rail" ref={railRef}>
          <div className="motion-track__bar" />
        </div>
      </div>
    </div>
  );
};

export default MotionTrack;
