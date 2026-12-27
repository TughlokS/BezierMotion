import React from 'react';

// ─────────────────────────────────────────────
//  SegmentedControl – pick one of a few options. All segments are equally
//  wide, so the thumb slides with a transform alone (no measuring).
// ─────────────────────────────────────────────

interface Props<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T, button: HTMLButtonElement) => void;
  className?: string;
}

function SegmentedControl<T extends string | number>({ label, options, value, onChange, className = '' }: Props<T>) {
  const index = options.findIndex((o) => o.value === value);
  return (
    <div
      className={`segmented ${className}`}
      role="group"
      aria-label={label}
      style={{ '--count': options.length, '--index': index } as React.CSSProperties}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="segmented__btn"
          aria-pressed={o.value === value}
          onClick={(e) => onChange(o.value, e.currentTarget)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default SegmentedControl;
