import React from 'react';

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

const Checkbox: React.FC<Props> = ({ label, checked, onChange, disabled = false }) => (
  <label className={`theme-checkbox-container${disabled ? ' is-disabled' : ''}`}>
    <input
      type="checkbox"
      className="theme-checkbox-input"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
    <div className="theme-checkbox-box">
      <svg className="theme-checkbox-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </div>
  </label>
);

export default Checkbox;
