import React from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { EASINGS } from '../../easing';
import ValueField from './ValueField';

// ─────────────────────────────────────────────
//  ValuesPane – compact dock: type exact values. A curve has one group per
//  handle; the other types have one per value.
// ─────────────────────────────────────────────

const ValuesPane: React.FC = () => {
  const { type } = usePlayground();
  const groups = type === 'curve'
    ? [{ label: 'Start handle', fields: [0, 1] }, { label: 'End handle', fields: [2, 3] }]
    : EASINGS[type].fields.map(({ label }, i) => ({ label, fields: [i] }));

  return (
    <div className="values-pane" key={type}>
      {groups.map(({ label, fields }) => (
        <fieldset key={label} className="values-pane__group">
          <legend>{label}</legend>
          {fields.map((i) => <ValueField key={i} index={i} />)}
        </fieldset>
      ))}
    </div>
  );
};

export default ValuesPane;
