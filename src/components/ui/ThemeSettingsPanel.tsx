import React, { useState, useRef, useEffect } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { THEME_PALETTES } from '../../hooks/useThemeColor';
import type { ThemeMode } from '../../context/PlaygroundContext';
import SegmentedControl from './SegmentedControl';
import { SettingsRow } from './SettingsRow';

const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'auto', label: 'System' },
];

export const ThemeSettingsPanel: React.FC = () => {
  const { activeColor, setActiveColor, themeMode, setThemeMode } = usePlayground();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close picker when clicking outside
  useEffect(() => {
    if (!isPickerOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isPickerOpen]);

  const activePalette = THEME_PALETTES[activeColor] || THEME_PALETTES.coral;

  return (
        <div className="window__group">
          <h2 className="window__group-title">Appearance</h2>

          <SettingsRow 
            title="Accent Color" 
            description="The color used for the curve, buttons and highlights."
          >
            <div className="accent-color-container" ref={pickerRef}>
              <div className="accent-color-preview-wrap">
                <button
                  type="button"
                  className="accent-color-preview-btn"
                  style={{ backgroundColor: activePalette.base }}
                  onClick={() => setIsPickerOpen(!isPickerOpen)}
                  aria-label={`Accent color picker, current color is ${activeColor}`}
                  aria-haspopup="true"
                  aria-expanded={isPickerOpen}
                />
              </div>
              
              {isPickerOpen && (
                <div className="accent-color-popover" role="radiogroup" aria-label="Accent Color Options">
                  {Object.keys(THEME_PALETTES).map((colorKey) => {
                    const isSelected = activeColor === colorKey;
                    const palette = THEME_PALETTES[colorKey];
                    
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={colorKey}
                        className={`color-swatch color-swatch--${colorKey} ${isSelected ? 'is-selected' : ''}`}
                        style={{ '--swatch-color': palette.base } as React.CSSProperties}
                        onClick={() => {
                          setActiveColor(colorKey);
                          setIsPickerOpen(false);
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </SettingsRow>

          <SettingsRow 
            title="Interface Style" 
            description="Choose light or dark, or follow your system setting."
          >
            <SegmentedControl label="Interface Style" options={THEME_MODES} value={themeMode} onChange={setThemeMode} />
          </SettingsRow>
        </div>
  );
};

export default ThemeSettingsPanel;
