import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useCurve } from '../../context/PlaygroundContext';
import type { CurveValues } from '../../context/PlaygroundContext';

// ─────────────────────────────────────────────
//  CurveValueField – one labelled, editable coordinate of the curve.
//  index: 0 = x1, 1 = y1, 2 = x2, 3 = y2
// ─────────────────────────────────────────────

const NAMES = ['x1', 'y1', 'x2', 'y2'];

const CurveValueField: React.FC<{ index: 0 | 1 | 2 | 3; label?: string }> = ({ index, label = NAMES[index] }) => {
  const { curveValues, applyCurve, activeHandle, hoveredHandle } = useCurve();
  const val = curveValues[index];
  const isX = index % 2 === 0;
  const handle = index < 2 ? 'p1' : 'p2';
  const highlighted = activeHandle === handle || hoveredHandle === handle;

  const [text, setText] = useState(val.toFixed(2));
  const cancelled = useRef(false);

  // Follow outside changes (handle drags, presets)
  useEffect(() => {
    setText(val.toFixed(2));
  }, [val]);

  const commit = useCallback(() => {
    const parsed = parseFloat(text.replace(',', '.'));
    if (!cancelled.current && Number.isFinite(parsed)) {
      // X must stay within 0–1; Y within -10–10
      const next = isX ? Math.max(0, Math.min(1, parsed)) : Math.max(-10, Math.min(10, parsed));
      // Leaving the field untouched must not round the stored value
      if (next !== +val.toFixed(2)) {
        const values = [...curveValues] as CurveValues;
        values[index] = next;
        applyCurve(values);
        setText(next.toFixed(2));
        return;
      }
    }
    cancelled.current = false;
    setText(val.toFixed(2));
  }, [text, val, isX, index, curveValues, applyCurve]);

  return (
    <label className={`value-field${highlighted ? ' is-highlighted' : ''}`}>
      <span className="value-field__label" aria-hidden="true">{label}</span>
      <input
        className="value-field__input"
        type="text"
        // X is always 0–1 → decimal keypad. Y can be negative, and iOS's
        // decimal keypad has no minus key, so Y keeps the full keyboard.
        inputMode={isX ? 'decimal' : 'text'}
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={(e) => {
          const el = e.currentTarget;
          cancelled.current = false;
          // Select all so typing replaces the value (deferred for iOS)
          requestAnimationFrame(() => el.select());
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          else if (e.key === 'Escape') {
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
        aria-label={`Bezier curve value ${NAMES[index]}`}
      />
    </label>
  );
};

export default CurveValueField;
