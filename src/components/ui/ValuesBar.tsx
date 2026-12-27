import React from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import CopyButton from './CopyButton';
import ValueField from './ValueField';

// ─────────────────────────────────────────────
//  ValuesBar – wide layout: the values of the current type next to the button
//  that copies them. As wide for every type, so switching never moves it.
//  A curve's four numbers need no names: they are grouped by handle.
// ─────────────────────────────────────────────

const ValuesBar: React.FC = () => {
  const { type } = usePlayground();
  return (
    <div className="values-bar" role="group" aria-label="Values">
      <div className="values-bar__fields" key={type}>
        {type === 'curve' ? (
          <>
            <ValueField index={0} />
            <ValueField index={1} />
            <span className="values-bar__divider" aria-hidden="true" />
            <ValueField index={2} />
            <ValueField index={3} />
          </>
        ) : (
          <>
            <ValueField index={0} labelled />
            <ValueField index={1} labelled />
          </>
        )}
      </div>
      <CopyButton />
    </div>
  );
};

export default ValuesBar;
