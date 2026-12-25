import React from 'react';
import { useAnimTarget } from '../../hooks/useAnimTarget';
import MotionTrack from './MotionTrack';

// ─────────────────────────────────────────────
//  MotionPreviews – the same easing applied to position, scale and opacity.
//  The engine animates transform / opacity on the registered elements only.
// ─────────────────────────────────────────────

const Preview: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="preview">
    <span className="preview__label">{label}</span>
    {children}
  </div>
);

export const PositionPreview: React.FC = () => (
  <Preview label="Position"><MotionTrack /></Preview>
);

export const ScalePreview: React.FC = () => {
  const ref = useAnimTarget<HTMLDivElement>('scale');
  return (
    <Preview label="Scale">
      <div className="preview__box" role="img" aria-label="Scale preview">
        <div className="preview__circle" ref={ref} />
      </div>
    </Preview>
  );
};

export const OpacityPreview: React.FC = () => {
  const ref = useAnimTarget<HTMLDivElement>('opacity');
  return (
    <Preview label="Opacity">
      <div className="preview__box preview__box--fade" role="img" aria-label="Opacity preview">
        <div className="preview__fill" ref={ref} />
      </div>
    </Preview>
  );
};
