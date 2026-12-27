import React, { Fragment } from 'react';
import { useEasing, usePlayground } from '../../context/PlaygroundContext';
import { formatValue } from '../../easing';

// ─────────────────────────────────────────────
//  EasingTitle – what you're editing, like a document title: the preset's
//  name, or "Custom curve" with a Save button. Saving is only offered while
//  there is something new to save, instead of a permanently greyed-out icon.
// ─────────────────────────────────────────────

/** Under the name in the compact layout. Alone here, because it changes while dragging. */
const Values: React.FC = () => {
  const { easing: { type, fields }, values } = useEasing();
  return (
    <span className="easing-title__values">
      {fields.map((field, i) => (
        <Fragment key={field.label}>
          {i > 0 && ', '}
          {/* Hidden when there is no room for it */}
          {type !== 'curve' && <span className="easing-title__label">{i ? field.label.toLowerCase() : field.label} </span>}
          {formatValue(field, values[i])}
        </Fragment>
      ))}
    </span>
  );
};

interface Props {
  showValues?: boolean;
  /** Makes the text a button, e.g. to jump to the value fields */
  onOpen?: () => void;
}

const EasingTitle: React.FC<Props> = ({ showValues = false, onOpen }) => {
  const { type, activePreset, setOpenWindow } = usePlayground();

  const text = (
    <>
      <span className="easing-title__name">
        {activePreset ? activePreset.title : <>Custom<span className="easing-title__type"> {type}</span></>}
      </span>
      {showValues && <Values />}
    </>
  );

  return (
    <div className={`easing-title${activePreset ? '' : ' is-unsaved'}`}>
      {onOpen ? (
        <button type="button" className="easing-title__text" onClick={onOpen} title="Edit values">{text}</button>
      ) : (
        <div className="easing-title__text">{text}</div>
      )}
      {!activePreset && (
        <button type="button" className="easing-title__save" onClick={() => setOpenWindow('save')} aria-label={`Save this ${type} as a preset`}>
          Save
        </button>
      )}
    </div>
  );
};

export default EasingTitle;
