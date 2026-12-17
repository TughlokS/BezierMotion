import React, { useState, useEffect, useRef } from 'react';
import { usePlayground, useCurve } from '../../context/PlaygroundContext';
import { MiniCurveIcon } from './PresetsPanel';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import './SaveModal.css';

// ─────────────────────────────────────────────
//  SaveModal – name and save the current curve.
//  Desktop: centred dialog. Phones: a bottom sheet that rides on top of
//  the on-screen keyboard (tracked through the VisualViewport API, so the
//  field and buttons never end up hidden behind the keyboard on iOS).
// ─────────────────────────────────────────────

const SaveModal: React.FC = () => {
  const { isSaveModalOpen, setSaveModalOpen, commitSavePreset } = usePlayground();
  const { curveValues } = useCurve();
  const [title, setTitle] = useState('New Preset');
  const inputRef = useRef<HTMLInputElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useFocusTrap(isSaveModalOpen);
  const pressStartedOnBackdrop = useRef(false);

  useEffect(() => {
    if (!isSaveModalOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the draft each time the dialog opens
    setTitle('New Preset');
    // Auto-focus and select all text when the dialog opens
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => window.clearTimeout(id);
  }, [isSaveModalOpen]);

  // Keep the backdrop sized to the *visible* viewport so the sheet sits above the keyboard.
  useEffect(() => {
    if (!isSaveModalOpen) return;
    const vv = window.visualViewport;
    const el = backdropRef.current;
    if (!vv || !el) return;
    const sync = () => {
      el.style.height = `${vv.height}px`;
      el.style.transform = `translateY(${vv.offsetTop}px)`;
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => {
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
    };
  }, [isSaveModalOpen]);

  if (!isSaveModalOpen) return null;

  const handleSave = () => {
    commitSavePreset(title);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSaveModalOpen(false);
    }
  };

  // Prepare curve data for MiniCurveIcon
  const cp1 = { X: curveValues[0], Y: curveValues[1] };
  const cp2 = { X: curveValues[2], Y: curveValues[3] };

  const fmt = (n: number) => parseFloat(n.toFixed(2)).toString();
  const valStr = `${fmt(cp1.X)}, ${fmt(cp1.Y)}, ${fmt(cp2.X)}, ${fmt(cp2.Y)}`;

  return (
    <div
      ref={backdropRef}
      className="save-modal-backdrop"
      onPointerDown={(e) => { pressStartedOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressStartedOnBackdrop.current) setSaveModalOpen(false);
      }}
    >
      <div
        className="save-modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-modal-heading"
        tabIndex={-1}
      >
        <div className="save-modal__grabber" aria-hidden="true" />
        <h2 className="save-modal__heading" id="save-modal-heading">Save Custom Preset</h2>

        {/* Large Preset Preview */}
        <div className="save-modal__preview">
          <div className="save-modal__icon-wrap">
            <MiniCurveIcon cp1={cp1} cp2={cp2} className="save-modal__icon" />
          </div>
          <div className="save-modal__details">
            <input
              ref={inputRef}
              className="save-modal__input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Preset Name"
              aria-label="Preset name"
              enterKeyHint="done"
              maxLength={40}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
            />
            <span className="save-modal__values">{valStr}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="save-modal__actions">
          <button type="button" className="save-modal__btn save-modal__btn--cancel" onClick={() => setSaveModalOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="save-modal__btn save-modal__btn--save"
            onClick={handleSave}
            disabled={!title.trim()}
          >
            Save Preset
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaveModal;
