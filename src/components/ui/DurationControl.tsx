import React, { useCallback, useState } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { DURATION_MAX, DURATION_MIN, DURATION_STOPS, formatDuration, nearestStop } from '../../utils/durationStops';

// ─────────────────────────────────────────────
//  DurationControl – label, slider and an editable value.
//  The slider walks DURATION_STOPS (fine steps below 1 s, coarse above), and
//  tapping the value turns it into a text field for anything in between.
// ─────────────────────────────────────────────

const LAST_STOP = DURATION_STOPS.length - 1;

const DurationControl: React.FC = () => {
  const { duration, setDuration } = usePlayground();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const stop = nearestStop(duration);
  const label = formatDuration(duration);

  // Focus + select as soon as the field mounts (runs inside the tap's task,
  // so iOS still treats it as user-initiated and shows the keyboard).
  const focusOnMount = useCallback((el: HTMLInputElement | null) => {
    el?.focus();
    el?.select();
  }, []);

  const commit = () => {
    const parsed = parseFloat(draft.replace(',', '.'));
    if (Number.isFinite(parsed)) setDuration(Math.min(DURATION_MAX, Math.max(DURATION_MIN, parsed)));
    setEditing(false);
  };

  return (
    <div className="duration">
      <span className="duration__label" id="duration-label">Duration</span>

      {editing ? (
        <input
          ref={focusOnMount}
          className="duration__value duration__value--editing"
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Duration in seconds"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur(); // blur commits
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          className="duration__value"
          onClick={() => {
            setDraft(String(+duration.toFixed(2)));
            setEditing(true);
          }}
          title="Type a duration"
          aria-label={`Duration ${label}. Edit`}
        >
          {label}
        </button>
      )}

      <input
        className="duration__slider"
        type="range"
        min={0}
        max={LAST_STOP}
        step={1}
        value={stop}
        onChange={(e) => setDuration(DURATION_STOPS[Number(e.target.value)])}
        style={{ '--fill': stop / LAST_STOP } as React.CSSProperties}
        aria-labelledby="duration-label"
        aria-valuetext={label}
      />
    </div>
  );
};

export default DurationControl;
