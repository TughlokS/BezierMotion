import React from 'react';

// ─────────────────────────────────────────────
//  icons – one outline set (24 px grid, 2 px stroke, round joins) shared by
//  the toolbars, the dock and the menu, so every control speaks the same
//  visual language. Shapes follow the Lucide conventions.
// ─────────────────────────────────────────────

interface IconProps {
  size?: number;
}

const Icon: React.FC<IconProps & { children: React.ReactNode }> = ({ size = 20, children }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

/** Brand mark: a curve between two anchor nodes. */
export const CurveLogoIcon: React.FC<IconProps> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ overflow: 'visible' }}>
    <path d="M4 20 C 8 8, 16 16, 20 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="4" cy="20" r="3" fill="var(--color-bg-base)" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="20" cy="4" r="3" fill="var(--color-bg-base)" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}><polyline points="6 9 12 15 18 9" /></Icon>
);

export const RecenterIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
  </Icon>
);

export const MagnetIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15" />
    <path d="m5 8 4 4M12 15l4 4" />
  </Icon>
);

/** Side panels around an open canvas. */
export const PanelsIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M8.5 4v16M15.5 4v16" />
  </Icon>
);

export const HelpIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" />
  </Icon>
);

export const SlidersIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <path d="M21 5h-7M10 5H3M21 12h-9M8 12H3M21 19h-5M12 19H3M14 3v4M8 10v4M16 17v4" />
  </Icon>
);

export const CopyIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <rect x="9" y="9" width="13" height="13" rx="2.5" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </Icon>
);

export const CheckIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}><polyline points="20 6 9 17 4 12" /></Icon>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 14 }) => (
  <Icon size={size}>
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Icon>
);

/** Dock: Presets – a small library of curves. */
export const PresetsIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M7.5 16.5c5 0 4-9 9-9" />
  </Icon>
);

/** Library: every preset. */
export const LibraryIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
  </Icon>
);

export const CurveIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}><path d="M3 20c10 0 8-16 18-16" /></Icon>
);

export const SpringIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}><path d="M3 21C5 21 5 3 8 3s3 12 6 12 2-5 4-5 1.5 2 3 2" /></Icon>
);

export const BounceIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}><path d="M3 3c4 0 6 8 7 17 1-9 6-9 7 0 .6-5 3-5 4 0" /></Icon>
);

export const UserIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="8" r="4.5" />
    <path d="M4 21c0-4 3.5-6 8-6s8 2 8 6" />
  </Icon>
);

/** Dock: Motion – an object with speed lines. */
export const MotionIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <circle cx="16" cy="12" r="5" />
    <path d="M7 7H4M8 12H2M7 17H4" />
  </Icon>
);

/** Dock: Values – number fields. */
export const ValuesIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
  </Icon>
);

export const SunIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </Icon>
);

export const MoonIcon: React.FC<IconProps> = (p) => (
  <Icon {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></Icon>
);
