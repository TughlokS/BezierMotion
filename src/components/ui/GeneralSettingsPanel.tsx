import React, { useState, useRef, useEffect } from 'react';
import { usePlayground, useCurve } from '../../context/PlaygroundContext';
import { PRECISION_OPTIONS, LOOP_PAUSE_OPTIONS, SNAP_STEP_OPTIONS } from '../../constants';
import { haptic } from '../../utils/haptics';
import { SettingsRow } from './SettingsRow';
import { formatBezier, formatCoords } from '../../utils/formatBezier';
import type { CopyFormat } from '../../types/settings';

const SNAP_STEPS = SNAP_STEP_OPTIONS;
const clampPct = (v: number) => Math.max(0, Math.min(100, v));

// Two-step destructive button: first click arms it, second click confirms.
// Disarms itself after a few seconds so a stray click never lingers.
const ConfirmButton: React.FC<{ label: string; confirmLabel: string; disabled?: boolean; onConfirm: () => void }> = ({
  label, confirmLabel, disabled, onConfirm,
}) => {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={`settings-danger-btn ${armed ? 'is-armed' : ''}`}
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
};

const FORMAT_LABELS: Record<CopyFormat, string> = {
  css: 'CSS',
  plaintext: 'Plaintext',
  float: 'Float',
  space: 'Space-separated',
  array: 'Array',
  custom: 'Custom Format...'
};

export const GeneralSettingsPanel: React.FC = () => {
  const {
    snapStep,
    setSnapStep,
    copyFormat,
    setCopyFormat,
    noSpaces,
    setNoSpaces,
    customFields,
    setCustomFields,
    precision,
    setPrecision,
    loopMode,
    setLoopMode,
    loopPause,
    setLoopPause,
    clickEffect,
    setClickEffect,
    resetSettings,
    customPresetCount,
    deleteAllCustomPresets,
  } = usePlayground();
  const { curveValues } = useCurve();

  const activeIndex = SNAP_STEPS.indexOf(snapStep) !== -1 ? SNAP_STEPS.indexOf(snapStep) : 2;
  const [inputValue, setInputValue] = useState<number>(activeIndex * 25);
  const [isDragging, setIsDragging] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isEditingCustom, setIsEditingCustom] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // Active slider drag (pointer capture keeps it alive outside the track)
  const sliderDragRef = useRef<{ id: number; startX: number; startVal: number; width: number; lastIndex: number } | null>(null);

  const [x1, y1, x2, y2] = formatCoords(curveValues, precision);

  useEffect(() => {
    if (!isDragging) {
      setInputValue(activeIndex * 25);
    }
  }, [activeIndex, isDragging]);



  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, []);

  // Auto-scroll scrollable body to fully reveal the dropdown when it opens
  useEffect(() => {
    if (isDropdownOpen && dropdownRef.current) {
      const scrollable = dropdownRef.current.closest('.theme-settings-panel__body');
      if (scrollable) {
        const timer = setTimeout(() => {
          const popover = dropdownRef.current?.querySelector('.copy-format-dropdown__popover');
          if (popover) {
            const popoverRect = popover.getBoundingClientRect();
            const scrollableRect = scrollable.getBoundingClientRect();
            
            if (popoverRect.bottom > scrollableRect.bottom) {
              const overflow = popoverRect.bottom - scrollableRect.bottom;
              scrollable.scrollBy({
                top: overflow + 16,
                behavior: 'smooth'
              });
            }
          }
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [isDropdownOpen]);

  // Auto-scroll scrollable body to fully reveal the custom editor wrapper when active
  useEffect(() => {
    if (isEditingCustom && dropdownRef.current) {
      const scrollable = dropdownRef.current.closest('.theme-settings-panel__body');
      if (scrollable) {
        const timer = setTimeout(() => {
          const wrapper = scrollable.querySelector('.preview-container-wrapper');
          if (wrapper) {
            const wrapperRect = wrapper.getBoundingClientRect();
            const scrollableRect = scrollable.getBoundingClientRect();
            
            if (wrapperRect.bottom > scrollableRect.bottom) {
              const overflow = wrapperRect.bottom - scrollableRect.bottom;
              scrollable.scrollBy({
                top: overflow + 16,
                behavior: 'smooth'
              });
            }
          }
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [isEditingCustom]);

  // ── Snap-step slider: one Pointer Events path for mouse, touch and pen ──
  // Press on the thumb to drag it; press anywhere on the track to jump to the
  // nearest step (and keep dragging from there). Releases snap to a step.
  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const width = rect.width - 68; // travel bounds (width - 2 * padding)
    if (width <= 0) return;

    let startVal = inputValue;
    if ((e.target as HTMLElement).closest('.slider-custom-thumb')) {
      e.preventDefault(); // grabbing the thumb: no text selection
    } else {
      const index = Math.round(clampPct(((e.clientX - rect.left - 34) / width) * 100) / 25);
      startVal = index * 25;
      setInputValue(startVal);
      if (SNAP_STEPS[index] !== snapStep) {
        setSnapStep(SNAP_STEPS[index]);
        haptic(4);
      }
    }
    track.setPointerCapture(e.pointerId);
    sliderDragRef.current = { id: e.pointerId, startX: e.clientX, startVal, width, lastIndex: Math.round(startVal / 25) };
    setIsDragging(true);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = sliderDragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const val = clampPct(d.startVal + ((e.clientX - d.startX) / d.width) * 100);
    setInputValue(val);
    const index = Math.round(val / 25);
    if (index !== d.lastIndex) {
      d.lastIndex = index;
      haptic(4); // a light tick each time the thumb crosses a step, like an iOS picker
    }
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = sliderDragRef.current;
    if (!d || d.id !== e.pointerId) return;
    sliderDragRef.current = null;
    setIsDragging(false);
    if (e.type === 'pointercancel') return; // e.g. the page took over to scroll: keep the old step
    const index = Math.round(clampPct(d.startVal + ((e.clientX - d.startX) / d.width) * 100) / 25);
    setInputValue(index * 25);
    setSnapStep(SNAP_STEPS[index]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    let nextIndex = activeIndex;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      nextIndex = Math.min(SNAP_STEPS.length - 1, activeIndex + 1);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      nextIndex = Math.max(0, activeIndex - 1);
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = SNAP_STEPS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    setSnapStep(SNAP_STEPS[nextIndex]);
    setInputValue(nextIndex * 25);
  };

  const handleSelectFormat = (format: CopyFormat) => {
    setCopyFormat(format);
    setIsDropdownOpen(false);
    if (format === 'custom') {
      setIsEditingCustom(true);
    } else {
      setIsEditingCustom(false);
    }
  };

  const handleFieldChange = (key: string, value: string) => {
    const updated = { ...customFields, [key]: value };
    setCustomFields(updated);
  };

  const handleSaveCustom = () => {
    setIsEditingCustom(false);
  };

  const handleListboxKeyDown = (e: React.KeyboardEvent, format: CopyFormat) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelectFormat(format);
    }
  };

  const isSpaceFormat = copyFormat === 'space';
  const isCustomFormat = copyFormat === 'custom';

  const previewText = isCustomFormat
    ? `${customFields.prefix}${x1}${customFields.d1}${y1}${customFields.d2}${x2}${customFields.d3}${y2}${customFields.suffix}`
    : formatBezier(curveValues, copyFormat, noSpaces, undefined, precision);

  return (
    <div className="theme-settings-panel">
      <h1 className="theme-settings-panel__title">General Settings</h1>

      <div className="theme-settings-panel__body">
        <div className="theme-settings-panel__section">
          <h2 className="theme-settings-panel__section-header">Grid</h2>

          <SettingsRow 
            title="Grid Snapping Steps" 
            description="Choose grid snapping intervals"
          >
            <div className={`slider-wrapper ${isDragging ? 'is-dragging' : ''}`}>
              <div 
                ref={trackRef}
                className="slider-track-container"
                onPointerDown={handleTrackPointerDown}
                onPointerMove={handleTrackPointerMove}
                onPointerUp={handleTrackPointerUp}
                onPointerCancel={handleTrackPointerUp}
                onKeyDown={handleKeyDown}
                tabIndex={0}
                role="slider"
                aria-label="Grid Snapping Steps"
                aria-valuemin={0.025}
                aria-valuemax={0.5}
                aria-valuenow={snapStep}
                aria-valuetext={`${snapStep} units`}
              >
                <div className="slider-track" />

                <div 
                  className="slider-custom-thumb" 
                  style={{ left: `calc(34px + (${inputValue} / 100) * (100% - 68px))` }}
                />
              </div>

              <div className="slider-labels">
                {SNAP_STEPS.map((step, i) => {
                  const labelPct = (i / (SNAP_STEPS.length - 1)) * 100;
                  const closestIndex = Math.round(inputValue / 25);
                  return (
                    <span 
                      key={i} 
                      className={`slider-label ${i === closestIndex ? 'is-active' : ''}`}
                      style={{ left: `calc(34px + (${labelPct} / 100) * (100% - 68px))` }}
                      onClick={() => {
                        setSnapStep(step);
                        setInputValue(i * 25);
                      }}
                    >
                      {step}
                    </span>
                  );
                })}
              </div>
            </div>
          </SettingsRow>
        </div>

        <div className="theme-settings-panel__section">
          <h2 className="theme-settings-panel__section-header">Animation</h2>

          <SettingsRow title="Loop Style" description="How the preview repeats after each pass.">
            <div className="segmented-control" role="group" aria-label="Loop Style" style={{ width: '240px' }}>
              <button
                type="button"
                className={`segmented-control__btn ${loopMode === 'pingpong' ? 'is-active' : ''}`}
                aria-pressed={loopMode === 'pingpong'}
                onClick={() => setLoopMode('pingpong')}
              >
                Back &amp; Forth
              </button>
              <button
                type="button"
                className={`segmented-control__btn ${loopMode === 'restart' ? 'is-active' : ''}`}
                aria-pressed={loopMode === 'restart'}
                onClick={() => setLoopMode('restart')}
              >
                Restart
              </button>
            </div>
          </SettingsRow>

          <SettingsRow title="Loop Pause" description="How long the preview holds at each end.">
            <div className="segmented-control" role="group" aria-label="Loop Pause" style={{ width: '240px' }}>
              {LOOP_PAUSE_OPTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`segmented-control__btn ${loopPause === s ? 'is-active' : ''}`}
                  aria-pressed={loopPause === s}
                  onClick={() => setLoopPause(s)}
                >
                  {s}s
                </button>
              ))}
            </div>
          </SettingsRow>
        </div>

        <div className="theme-settings-panel__section">
          <h2 className="theme-settings-panel__section-header">Export</h2>

          <SettingsRow title="Copy Format" description="Select the structural schema for copied vectors.">
            <div className="copy-format-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="copy-format-dropdown__btn"
                aria-haspopup="listbox"
                aria-expanded={isDropdownOpen}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              >
                {FORMAT_LABELS[copyFormat]}
                <span className={`chevron-icon ${isDropdownOpen ? 'is-open' : ''}`}>▾</span>
              </button>

              {isDropdownOpen && (
                <div className="copy-format-dropdown__popover" role="listbox">
                  {(Object.keys(FORMAT_LABELS) as CopyFormat[])
                    .filter((f) => f !== 'custom')
                    .map((format) => (
                      <div
                        key={format}
                        role="option"
                        tabIndex={0}
                        aria-selected={copyFormat === format}
                        className={`copy-format-dropdown__option ${copyFormat === format ? 'is-selected' : ''}`}
                        onClick={() => handleSelectFormat(format)}
                        onKeyDown={(e) => handleListboxKeyDown(e, format)}
                      >
                        {FORMAT_LABELS[format]}
                      </div>
                    ))}
                  <div className="copy-format-dropdown__separator" />
                  <div
                    role="option"
                    tabIndex={0}
                    aria-selected={copyFormat === 'custom'}
                    className="copy-format-dropdown__option copy-format-dropdown__option--custom"
                    onClick={() => handleSelectFormat('custom')}
                    onKeyDown={(e) => handleListboxKeyDown(e, 'custom')}
                  >
                    <svg className="pencil-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                    Custom Template
                  </div>
                </div>
              )}
            </div>
          </SettingsRow>

          <SettingsRow title="Decimal Places" description="Round copied values to this many decimals.">
            <div className="segmented-control" role="group" aria-label="Decimal Places" style={{ width: '180px' }}>
              {PRECISION_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`segmented-control__btn ${precision === p ? 'is-active' : ''}`}
                  aria-pressed={precision === p}
                  onClick={() => setPrecision(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </SettingsRow>

          <SettingsRow title="No spaces between values" description="Remove spaces between values">
            <label className={`theme-checkbox-container ${(isSpaceFormat || isCustomFormat) ? 'is-disabled' : ''}`}>
              <input
                type="checkbox"
                className="theme-checkbox-input"
                checked={(isSpaceFormat || isCustomFormat) ? false : noSpaces}
                disabled={isSpaceFormat || isCustomFormat}
                onChange={(e) => setNoSpaces(e.target.checked)}
              />
              <div className="theme-checkbox-box">
                <svg className="theme-checkbox-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            </label>
          </SettingsRow>

          {/* Dynamic Preview and Segmented Editing Box */}
          <div className={`preview-container-wrapper ${isEditingCustom ? 'is-editing' : ''}`}>
            <div className="preview-label">Format Preview</div>
            <div className="custom-preview-box">
              {isEditingCustom ? (
                <div className="segmented-input-strip">
                  <input 
                    type="text" 
                    className="strip-input prefix" 
                    value={customFields.prefix} 
                    onChange={e => handleFieldChange('prefix', e.target.value)} 
                    placeholder="prefix"
                  />
                  <span className="coord-token">{x1}</span>
                  <input 
                    type="text" 
                    className="strip-input delimiter" 
                    value={customFields.d1} 
                    onChange={e => handleFieldChange('d1', e.target.value)} 
                    placeholder=","
                  />
                  <span className="coord-token">{y1}</span>
                  <input 
                    type="text" 
                    className="strip-input delimiter" 
                    value={customFields.d2} 
                    onChange={e => handleFieldChange('d2', e.target.value)} 
                    placeholder=","
                  />
                  <span className="coord-token">{x2}</span>
                  <input 
                    type="text" 
                    className="strip-input delimiter" 
                    value={customFields.d3} 
                    onChange={e => handleFieldChange('d3', e.target.value)} 
                    placeholder=","
                  />
                  <span className="coord-token">{y2}</span>
                  <input 
                    type="text" 
                    className="strip-input suffix" 
                    value={customFields.suffix} 
                    onChange={e => handleFieldChange('suffix', e.target.value)} 
                    placeholder="suffix"
                  />
                  <button type="button" className="custom-done-btn" onClick={handleSaveCustom}>
                    Done
                  </button>
                </div>
              ) : (
                <div className="static-preview-text">
                  <span className="export-preview-box__code">{previewText}</span>
                  {isCustomFormat && (
                    <button type="button" className="inline-edit-trigger" onClick={() => setIsEditingCustom(true)}>
                      Edit
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="theme-settings-panel__section">
          <h2 className="theme-settings-panel__section-header">Interface</h2>

          <SettingsRow title="Click Effect" description="Show a small burst wherever you click.">
            <label className="theme-checkbox-container">
              <input
                type="checkbox"
                className="theme-checkbox-input"
                checked={clickEffect}
                onChange={(e) => setClickEffect(e.target.checked)}
              />
              <div className="theme-checkbox-box">
                <svg className="theme-checkbox-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            </label>
          </SettingsRow>
        </div>

        <div className="theme-settings-panel__section">
          <h2 className="theme-settings-panel__section-header">Data</h2>

          <SettingsRow title="Custom Presets" description={`Delete every preset you've saved (${customPresetCount}). Built-in presets stay.`}>
            <ConfirmButton
              label="Delete All"
              confirmLabel="Click to confirm"
              disabled={customPresetCount === 0}
              onConfirm={deleteAllCustomPresets}
            />
          </SettingsRow>

          <SettingsRow title="Reset Settings" description="Restore every setting to its default. Your presets are kept.">
            <ConfirmButton
              label="Reset"
              confirmLabel="Click to confirm"
              onConfirm={resetSettings}
            />
          </SettingsRow>
        </div>
      </div>
    </div>
  );
};

export default GeneralSettingsPanel;
