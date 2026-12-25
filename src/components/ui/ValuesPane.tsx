import React from 'react';
import CurveValueField from './CurveValueField';

// ─────────────────────────────────────────────
//  ValuesPane – compact dock: type exact values, one card per handle.
// ─────────────────────────────────────────────

const ValuesPane: React.FC = () => (
  <div className="values-pane">
    <fieldset className="values-pane__group">
      <legend>Start handle</legend>
      <CurveValueField index={0} />
      <CurveValueField index={1} />
    </fieldset>
    <fieldset className="values-pane__group">
      <legend>End handle</legend>
      <CurveValueField index={2} />
      <CurveValueField index={3} />
    </fieldset>
  </div>
);

export default ValuesPane;
