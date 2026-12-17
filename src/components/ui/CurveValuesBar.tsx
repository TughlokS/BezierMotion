import React, { useState, useEffect, useCallback, useRef } from 'react';
import { usePlayground, useCurve } from '../../context/PlaygroundContext';
import type { CurveValues } from '../../context/PlaygroundContext';
import { formatBezier } from '../../utils/formatBezier';
import { haptic } from '../../utils/haptics';

// ─────────────────────────────────────────────
//  EditableCurveValue – local state handler for inputs
// ─────────────────────────────────────────────

interface EditableCurveValueProps {
  val: number;
  index: number;
  isActive: boolean;
  onCommit: (index: number, newVal: number) => void;
}

const LABELS = ['x1', 'y1', 'x2', 'y2'];

const EditableCurveValue: React.FC<EditableCurveValueProps> = React.memo(({ val, index, isActive, onCommit }) => {
  const [localStr, setLocalStr] = useState(val.toFixed(2));
  const isX = index % 2 === 0;

  // Sync down if external value changes (like when handles are dragged)
  useEffect(() => {
    setLocalStr(val.toFixed(2));
  }, [val]);

  const handleCommit = () => {
    const parsed = parseFloat(localStr.replace(',', '.'));
    if (!isNaN(parsed)) {
      onCommit(index, parsed);
      setLocalStr(val.toFixed(2));
    } else {
      setLocalStr(val.toFixed(2)); // Revert if invalid
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setLocalStr(val.toFixed(2));
      requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
    }
  };

  return (
    <div className="curve-value-box">
      <input
        className={`curve-value-box__input ${isActive ? 'curve-value-box__input--is-dragged' : ''}`}
        type="text"
        // X is always 0–1 → decimal keypad. Y can be negative, and iOS's
        // decimal keypad has no minus key, so Y keeps the full keyboard.
        inputMode={isX ? 'decimal' : 'text'}
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={localStr}
        onChange={(e) => setLocalStr(e.target.value)}
        onFocus={(e) => {
          const el = e.currentTarget;
          // Select all so typing replaces the value (deferred for iOS).
          requestAnimationFrame(() => el.select());
        }}
        onBlur={handleCommit}
        onKeyDown={onKeyDown}
        placeholder="0.00"
        aria-label={`Bezier curve value ${LABELS[index]}`}
      />
    </div>
  );
});
EditableCurveValue.displayName = 'EditableCurveValue';

/** Copy text, falling back to a hidden textarea where the async Clipboard API isn't allowed (http, old iOS). */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  // 16px avoids iOS zooming in; off-screen + fixed avoids any scroll jump.
  el.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px;';
  document.body.appendChild(el);
  const selection = document.getSelection();
  const previous = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
  el.select();
  el.setSelectionRange(0, text.length); // iOS needs an explicit range
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(el);
  if (previous && selection) {
    selection.removeAllRanges();
    selection.addRange(previous);
  }
  return ok;
}

// ─────────────────────────────────────────────
//  CurveValuesBar – editable display of the 4 bezier values + copy button
// ─────────────────────────────────────────────

const CurveValuesBar: React.FC = () => {
  const { curveValues, setCurveValues, activeHandle, hoveredHandle } = useCurve();
  const { copyFormat, noSpaces, customFields, precision } = usePlayground();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef(0);

  const curveRef = useRef(curveValues);
  useEffect(() => { curveRef.current = curveValues; }, [curveValues]);

  const handleValueCommit = useCallback((index: number, rawVal: number) => {
    const isX = index === 0 || index === 2;
    // Clamp constraints: X must be [0, 1], Y must be [-10, 10]
    const clamped = isX ? Math.max(0, Math.min(1, rawVal)) : Math.max(-10, Math.min(10, rawVal));
    const current = curveRef.current;
    // Only update context if the array actually changes to prevent needless re-renders
    if (current[index] !== clamped) {
      const newValues = [...current] as CurveValues;
      newValues[index] = clamped;
      setCurveValues(newValues);
    }
  }, [setCurveValues]);

  const handleCopy = useCallback(async () => {
    const text = formatBezier(curveValues, copyFormat, noSpaces, customFields, precision);
    const ok = await copyText(text);
    if (!ok) return;
    haptic(10);
    setCopied(true);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
  }, [curveValues, copyFormat, noSpaces, customFields, precision]);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  return (
    <div className="curve-values-bar" aria-label="Bezier curve values editor">
      {curveValues.map((val, i) => {
        const isActiveContext =
          ((activeHandle === 'p1' || hoveredHandle === 'p1') && (i === 0 || i === 1)) ||
          ((activeHandle === 'p2' || hoveredHandle === 'p2') && (i === 2 || i === 3));

        return (
          <EditableCurveValue
            key={i}
            index={i}
            val={val}
            isActive={isActiveContext}
            onCommit={handleValueCommit}
          />
        );
      })}

      {/* Divider between values and copy button */}
      <div className="curve-values-bar__divider" aria-hidden="true" />

      {/* Copy cubic-bezier() to clipboard */}
      <button
        type="button"
        className={`curve-values-bar__copy-btn ${copied ? 'curve-values-bar__copy-btn--copied' : ''}`}
        onClick={handleCopy}
        title={copied ? 'Copied!' : 'Copy cubic-bezier() value'}
        aria-label={copied ? 'Copied to clipboard' : 'Copy cubic-bezier value to clipboard'}
      >
        {copied ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </div>
  );
};

export default CurveValuesBar;
