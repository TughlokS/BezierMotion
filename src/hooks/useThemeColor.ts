import { useEffect, useState } from 'react';
import { storage } from '../utils/storage';

const THEME_STORAGE_KEY = 'app-brand-color';

export interface ThemeTokens {
  base: string;
  hover: string;
  active: string;
  /** Fill behind white text (4.5:1 or better) */
  solid: string;
  light: string;
  rgb: string;
}

export const THEME_PALETTES: Record<string, ThemeTokens> = {
  coral: { base: '#f5715f', hover: '#e05a48', active: '#cc4b3a', solid: '#d34431', light: '#fef0ee', rgb: '245, 113, 95' },
  violet: { base: '#8b5cf6', hover: '#7c3aed', active: '#6d28d9', solid: '#7c3aed', light: '#f5f3ff', rgb: '139, 92, 246' },
  blue: { base: '#1f8ad1', hover: '#1974b0', active: '#145f90', solid: '#1974b0', light: '#f0f8fd', rgb: '31, 138, 209' },
  emerald: { base: '#148f66', hover: '#117453', active: '#0d5e43', solid: '#117453', light: '#edfcf7', rgb: '20, 143, 102' },
  crimson: { base: '#cc233f', hover: '#b01c34', active: '#941529', solid: '#cc233f', light: '#fdf0f2', rgb: '204, 35, 63' },
  sage: { base: '#59848a', hover: '#4d7278', active: '#416065', solid: '#4d7278', light: '#f6f9f9', rgb: '89, 132, 138' }
};

export function useThemeColor(initialColorKey = 'coral') {
  const [activeColor, setActiveColor] = useState(() => {
    const stored = storage.get(THEME_STORAGE_KEY);
    return (stored && THEME_PALETTES[stored]) ? stored : initialColorKey;
  });

  useEffect(() => {
    const tokens = THEME_PALETTES[activeColor];
    if (!tokens) return;

    const root = document.documentElement;
    root.style.setProperty('--color-brand-base', tokens.base);
    root.style.setProperty('--color-brand-hover', tokens.hover);
    root.style.setProperty('--color-brand-active', tokens.active);
    root.style.setProperty('--color-brand-solid', tokens.solid);
    root.style.setProperty('--color-brand-light', tokens.light);
    root.style.setProperty('--color-brand-base-rgb', tokens.rgb);

    storage.set(THEME_STORAGE_KEY, activeColor);
  }, [activeColor]);

  return { activeColor, setActiveColor };
}
