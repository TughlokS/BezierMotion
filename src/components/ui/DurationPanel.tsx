import React, { useCallback, useState } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';

// ─────────────────────────────────────────────
//  DurationPanel – range slider 0.1 → 10 s, with an editable pill value.
//  The pill turns into a decimal text field (numeric keypad on phones,
//  "Done" return key, comma accepted as a decimal separator).
// ─────────────────────────────────────────────

const MIN = 0.1;
const MAX = 10;

const DurationPanel: React.FC = () => {
  const { duration, setDuration } = usePlayground();
  const [editing, setEditing] = useState(false);
  const [rawInput, setRawInput] = useState('');

  // % fill for the slider track
  const fillPct = ((duration - MIN) / (MAX - MIN)) * 100;

  // Focus + select as soon as the field mounts (runs inside the tap's task,
  // so iOS still treats it as user-initiated and shows the keyboard).
  const focusOnMount = useCallback((el: HTMLInputElement | null) => {
    if (el) {
      el.focus();
      el.select();
    }
  }, []);

  /* ── Slider ── */
  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDuration(parseFloat(e.target.value));
  };

  /* ── Editable pill ── */
  const startEdit = () => {
    setRawInput(duration.toFixed(1));
    setEditing(true);
  };

  const commitEdit = () => {
    const parsed = parseFloat(rawInput.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      setDuration(Math.min(MAX, Math.max(MIN, parsed)));
    }
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur(); // blur commits
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setEditing(false);
    }
  };

  return (
    <div className="anim-panel" id="duration-panel">
      <div className="anim-panel__header">
        <span className="anim-panel__label" id="duration-label">DURATION</span>

        {/* Editable seconds pill */}
        {editing ? (
          <input
            ref={focusOnMount}
            className="duration-pill duration-pill--editing"
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Duration in seconds"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <button
            type="button"
            className="duration-pill"
            onClick={startEdit}
            title="Tap to type a duration"
            aria-label={`Duration ${duration.toFixed(1)} seconds. Edit`}
          >
            {duration.toFixed(1)}s
          </button>
        )}
      </div>

      {/* Slider */}
      <div className="duration-slider-wrap">
        <input
          className="duration-slider"
          type="range"
          min={MIN}
          max={MAX}
          step={0.1}
          value={duration}
          onChange={handleSlider}
          style={{ '--fill-pct': `${fillPct}%` } as React.CSSProperties}
          aria-labelledby="duration-label"
          aria-valuetext={`${duration.toFixed(1)} seconds`}
        />
      </div>
    </div>
  );
};

export default DurationPanel;
