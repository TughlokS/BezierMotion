import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PRECISION_OPTIONS } from '../../constants';
import { useEasing, usePlayground } from '../../context/PlaygroundContext';
import { EASING_LIST } from '../../easing';
import type { EasingType } from '../../easing';
import { COPY_FORMATS, CUSTOM_FORMAT, TOKENS, exportEasing } from '../../easing/export';
import Checkbox from './Checkbox';
import SegmentedControl from './SegmentedControl';
import { SettingsRow } from './SettingsRow';

// ─────────────────────────────────────────────
//  ExportSettings – what the Copy button writes. Every easing type has its own
//  format; the preview shows exactly what would be copied.
// ─────────────────────────────────────────────

const TYPES = EASING_LIST.map(({ type, label }) => ({ value: type, label }));
const PRECISIONS = PRECISION_OPTIONS.map((p) => ({ value: p, label: String(p) }));

const FormatSelect: React.FC<{ type: EasingType }> = ({ type }) => {
  const { copyFormats, setCopyFormat } = usePlayground();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const options = [...COPY_FORMATS[type], { id: CUSTOM_FORMAT, label: 'Custom template' }];
  const selected = options.find((o) => o.id === copyFormats[type]) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // The list can end up below the edge of the scroll area
  const reveal = useCallback((el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  const choose = (id: string) => {
    setCopyFormat(type, id);
    setOpen(false);
  };

  return (
    <div className="copy-format-dropdown" ref={rootRef}>
      <button
        type="button"
        className="copy-format-dropdown__btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Copy format: ${selected.label}`}
        onClick={() => setOpen(!open)}
      >
        {selected.label}
        <span className={`chevron-icon${open ? ' is-open' : ''}`} aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="copy-format-dropdown__popover" role="listbox" ref={reveal}>
          {options.map(({ id, label }) => (
            <div
              key={id}
              role="option"
              tabIndex={0}
              aria-selected={id === selected.id}
              className={`copy-format-dropdown__option${id === selected.id ? ' is-selected' : ''}${id === CUSTOM_FORMAT ? ' copy-format-dropdown__option--custom' : ''}`}
              onClick={() => choose(id)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                choose(id);
              }}
            >
              {label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/** Free text around the values. Tapping a value puts it where the cursor is. */
const TemplateEditor: React.FC<{ type: EasingType }> = ({ type }) => {
  const { templates, setTemplate } = usePlayground();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const insert = (token: string) => {
    const el = textRef.current;
    if (!el) return;
    el.setRangeText(token, el.selectionStart, el.selectionEnd, 'end');
    setTemplate(type, el.value);
  };

  return (
    <div className="template">
      <label className="preview-label" htmlFor="copy-template">Template</label>
      <textarea
        ref={textRef}
        id="copy-template"
        className="template__text"
        rows={2}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        value={templates[type]}
        onChange={(e) => setTemplate(type, e.target.value)}
      />
      <div className="template__tokens" role="group" aria-label="Insert a value">
        {Object.keys(TOKENS[type]).map((name) => (
          <button
            key={name}
            type="button"
            className="template__token"
            onMouseDown={(e) => e.preventDefault()} // the cursor stays in the text
            onClick={() => insert(`{${name}}`)}
          >
            {`{${name}}`}
          </button>
        ))}
      </div>
    </div>
  );
};

const ExportSettings: React.FC = () => {
  const { type: currentType, copyFormats, templates, precision, setPrecision, noSpaces, setNoSpaces } = usePlayground();
  const { states } = useEasing();
  const [type, setType] = useState(currentType);

  const isCustom = copyFormats[type] === CUSTOM_FORMAT;
  const hasSpacing = COPY_FORMATS[type].some((f) => f.id === copyFormats[type] && f.spacing);
  const { values, duration } = states[type];

  return (
    <>
      <SettingsRow title="Copy Format" description="What the Copy button writes. Each type has its own.">
        <div className="settings-stack">
          <SegmentedControl label="Type" options={TYPES} value={type} onChange={setType} />
          <FormatSelect key={type} type={type} />
        </div>
      </SettingsRow>

      <SettingsRow title="Decimal Places" description="Round copied values to this many decimals.">
        <SegmentedControl label="Decimal Places" options={PRECISIONS} value={precision} onChange={setPrecision} />
      </SettingsRow>

      <SettingsRow title="No spaces between values" description="Leave out the space after each comma.">
        <Checkbox label="No spaces between values" checked={hasSpacing && noSpaces} disabled={!hasSpacing} onChange={setNoSpaces} />
      </SettingsRow>

      {isCustom && <TemplateEditor key={type} type={type} />}

      <div className="format-preview">
        <div className="preview-label">Preview</div>
        <pre className="format-preview__code" tabIndex={0} aria-label="Preview of the copied text">
          {exportEasing(type, values, duration, { copyFormats, templates, precision, noSpaces })}
        </pre>
      </div>
    </>
  );
};

export default ExportSettings;
