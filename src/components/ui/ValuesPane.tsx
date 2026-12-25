import React from 'react';
import CurveValueField from './CurveValueField';

// ─────────────────────────────────────────────
//  ValuesPane – compact dock: type exact values, one card per handle.
// ─────────────────────────────────────────────

const ValuesPane: React.FC = () => (
  <div className="values-pane">
    <fieldset className="values-pane__group">
      <legend>Start handle</legend>
      <CurveValueField index={0} label="X" />
      <CurveValueField index={1} label="Y" />
    </fieldset>
    <fieldset className="values-pane__group">
      <legend>End handle</legend>
      <CurveValueField index={2} label="X" />
      <CurveValueField index={3} label="Y" />
    </fieldset>
  </div>
);

export default ValuesPane;
