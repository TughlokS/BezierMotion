import React from 'react';
import { useCopyEasing } from '../../hooks/useCopyEasing';
import { CheckIcon, CopyIcon } from './icons';

// ─────────────────────────────────────────────
//  CopyButton – the app's one primary action, so it's the only solid button
//  on screen. Both labels are always laid out (stacked in one grid cell), so
//  the button never changes width when "Copy" becomes "Copied".
// ─────────────────────────────────────────────

const CopyButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { copied, copy } = useCopyEasing();
  return (
    <>
      <button
        type="button"
        className={`copy-btn${copied ? ' is-copied' : ''} ${className}`}
        onClick={copy}
        aria-label={copied ? 'Copied to clipboard' : 'Copy to clipboard'}
        title="Copy in the format chosen in Settings"
      >
        <span className="copy-btn__face copy-btn__face--idle" aria-hidden="true"><CopyIcon size={18} />Copy</span>
        <span className="copy-btn__face copy-btn__face--done" aria-hidden="true"><CheckIcon size={18} />Copied</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </>
  );
};

export default CopyButton;
