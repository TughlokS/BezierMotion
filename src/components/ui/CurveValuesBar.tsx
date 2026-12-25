import React from 'react';
import CurveValueField from './CurveValueField';
import CopyButton from './CopyButton';

// ─────────────────────────────────────────────
//  CurveValuesBar – wide layout: the four curve values, grouped by handle,
//  next to the button that copies them.
// ─────────────────────────────────────────────

const CurveValuesBar: React.FC = () => (
  <div className="values-bar" role="group" aria-label="Curve values">
    <CurveValueField index={0} />
    <CurveValueField index={1} />
    <span className="values-bar__divider" aria-hidden="true" />
    <CurveValueField index={2} />
    <CurveValueField index={3} />
    <CopyButton />
  </div>
);

export default CurveValuesBar;
