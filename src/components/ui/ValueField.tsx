import React, { useId, useRef, useState } from 'react';
import { useEasing } from '../../context/PlaygroundContext';
import { formatValue } from '../../easing';

// ─────────────────────────────────────────────
//  ValueField – one editable value of the easing on the canvas. It lights up
//  with the handle that changes it. Give it a key per easing type, so a
//  half-typed value never ends up in another type.
// ─────────────────────────────────────────────

interface Props {
  index: number;
  /** Show the name inside the field */
  labelled?: boolean;
}

const ValueField: React.FC<Props> = ({ index, labelled = false }) => {
  const { easing, values, applyValues, activeHandle, hoveredHandle } = useEasing();
  const field = easing.fields[index];
  const { label, min, max, decimals, unit, handle, stepper } = field;
  const value = values[index];
  // Coordinates always show their decimals, so the text doesn't jump around
  const text = unit ? formatValue(field, value) : value.toFixed(decimals);

  // What is being typed; null follows the easing
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  const id = useId();

  const apply = (next: number) => applyValues(easing.clamp(values.map((v, i) => (i === index ? next : v)), index));

  const commit = () => {
    const parsed = parseFloat((draft ?? '').replace(',', '.'));
    // Leaving the field untouched must not round the stored value
    if (!cancelled.current && Number.isFinite(parsed) && parsed !== parseFloat(text)) apply(parsed);
    cancelled.current = false;
    setDraft(null);
  };

  const highlighted = handle !== null && (activeHandle === handle || hoveredHandle === handle);

  const step = (by: -1 | 1) => (
    <button
      type="button"
      className="value-field__step"
      onClick={() => apply(value + by)}
      disabled={by < 0 ? value <= min : value >= max}
      aria-label={`${by < 0 ? 'Fewer' : 'More'} ${label.toLowerCase()}`}
    >
      {by < 0 ? '−' : '+'}
    </button>
  );

  return (
    <div className={`value-field${highlighted ? ' is-highlighted' : ''}${stepper ? ' value-field--stepper' : ''}`}>
      {labelled && <label className="value-field__label" htmlFor={id}>{label}</label>}
      {stepper && step(-1)}
      <input
        id={id}
        className="value-field__input"
        type="text"
        // iOS's decimal keypad has no minus key
        inputMode={min < 0 ? 'text' : decimals ? 'decimal' : 'numeric'}
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={draft ?? text}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => {
          // Select all so typing replaces the value (deferred for iOS)
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') cancelled.current = true;
          if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
        }}
        aria-label={label}
      />
      {stepper && step(1)}
    </div>
  );
};

export default ValueField;
