import React from 'react';
import { useCurve, usePlayground } from '../../context/PlaygroundContext';
import { presetMatches } from '../../utils/presetMatch';
import { formatCoords } from '../../utils/formatBezier';

// ─────────────────────────────────────────────
//  CurveTitle – what you're editing, like a document title: the preset's
//  name, or "Custom curve" with a Save button. Saving is only offered while
//  there is something new to save, instead of a permanently greyed-out icon.
// ─────────────────────────────────────────────

interface Props {
  /** Show the four values under the name (compact layout) */
  showValues?: boolean;
  /** Makes the text a button, e.g. to jump to the value fields */
  onOpen?: () => void;
}

const CurveTitle: React.FC<Props> = ({ showValues = false, onOpen }) => {
  const { curveValues } = useCurve();
  const { presets, selectedPresetId, saveCustomPreset } = usePlayground();

  const matching = presets.filter((p) => presetMatches(p, curveValues));
  const preset = matching.find((p) => p.id === selectedPresetId) ?? matching[0];
  const name = preset?.title ?? 'Custom curve';

  const text = (
    <>
      <span className="curve-title__name">{name}</span>
      {showValues && <span className="curve-title__values">{formatCoords(curveValues).join(', ')}</span>}
    </>
  );

  return (
    <div className={`curve-title${preset ? '' : ' is-unsaved'}`}>
      {onOpen ? (
        <button type="button" className="curve-title__text" onClick={onOpen} title="Edit values">{text}</button>
      ) : (
        <div className="curve-title__text">{text}</div>
      )}
      {!preset && (
        <button type="button" className="curve-title__save" onClick={saveCustomPreset} aria-label="Save current curve as a preset">
          Save
        </button>
      )}
    </div>
  );
};

export default CurveTitle;
