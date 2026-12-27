import React, { useState, useEffect, useRef } from 'react';
import { usePlayground, useEasing } from '../../context/PlaygroundContext';
import { describeValues } from '../../easing';
import PresetCanvas from './PresetCanvas';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import './SaveModal.css';

// ─────────────────────────────────────────────
//  SaveModal – name and save what is on the canvas.
//  Desktop: centred dialog. Phones: a bottom sheet that rides on top of
//  the on-screen keyboard (tracked through the VisualViewport API, so the
//  field and buttons never end up hidden behind the keyboard on iOS).
// ─────────────────────────────────────────────

const SaveDialog: React.FC = () => {
  const { setOpenWindow, savePreset } = usePlayground();
  const { easing, values } = useEasing();
  const [title, setTitle] = useState('New Preset');
  const inputRef = useRef<HTMLInputElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useFocusTrap(true);
  const pressStartedOnBackdrop = useRef(false);

  useEffect(() => {
    // Auto-focus and select all text when the dialog opens
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => window.clearTimeout(id);
  }, []);

  // Keep the backdrop sized to the *visible* viewport so the sheet sits above the keyboard.
  useEffect(() => {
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
  }, []);

  const close = () => setOpenWindow(null);
  const save = () => {
    if (title.trim()) savePreset(title.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  return (
    <div
      ref={backdropRef}
      className="save-modal-backdrop"
      onPointerDown={(e) => { pressStartedOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressStartedOnBackdrop.current) close();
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
        <h2 className="save-modal__heading" id="save-modal-heading">Save as preset</h2>

        {/* Large Preset Preview */}
        <div className="save-modal__preview">
          <div className="save-modal__canvas mini-canvas">
            <PresetCanvas type={easing.type} values={values} />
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
            <span className="save-modal__values">{describeValues(easing.type, values)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="save-modal__actions">
          <button type="button" className="save-modal__btn save-modal__btn--cancel" onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="save-modal__btn save-modal__btn--save"
            onClick={save}
            disabled={!title.trim()}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

/** Mounted while open, so it always starts fresh. */
const SaveModal: React.FC = () => {
  const { openWindow } = usePlayground();
  return openWindow === 'save' ? <SaveDialog /> : null;
};

export default SaveModal;
