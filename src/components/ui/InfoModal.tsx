import React, { useEffect, useState, useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useMediaQuery } from '../../hooks';
import { COMPACT_LAYOUT_QUERY } from '../../constants';
import './SettingsModal.css'; // Re-use settings modal styling for 100% design consistency

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type InfoCategoryId = 'welcome' | 'canvas' | 'presets' | 'animation' | 'export' | 'interface';

const WelcomeIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const CanvasIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="9" cy="9" r="2" />
    <circle cx="15" cy="15" r="2" />
    <line x1="9" y1="9" x2="15" y2="15" />
  </svg>
);

const PresetsIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

const MouseBadge: React.FC<{ children: React.ReactNode; title?: string }> = ({ children, title }) => (
  <span 
    title={title}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--color-brand-wash)',
      border: '1px solid rgba(var(--color-brand-base-rgb), 0.15)',
      borderRadius: '100px',
      padding: '0 8px',
      margin: '0 4px',
      height: '24px',
      boxSizing: 'border-box',
      verticalAlign: 'middle',
      cursor: title ? 'help' : 'default',
    }}
  >
    {children}
  </span>
);

const LeftMouseIcon: React.FC = () => (
  <MouseBadge title="Left Mouse Button">
    <svg width="11" height="14" viewBox="0 0 24 32" style={{ display: 'block', color: 'var(--color-brand-base)' }} aria-hidden="true">
      <rect x="2" y="2" width="20" height="28" rx="10" stroke="currentColor" strokeWidth="2" fill="none" />
      <path d="M12 2 A 10 10 0 0 0 2 12 L 12 12 Z" fill="currentColor" />
      <line x1="12" y1="2" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="2" />
    </svg>
  </MouseBadge>
);

const RightMouseIcon: React.FC = () => (
  <MouseBadge title="Right Mouse Button">
    <svg width="11" height="14" viewBox="0 0 24 32" style={{ display: 'block', color: 'var(--color-brand-base)' }} aria-hidden="true">
      <rect x="2" y="2" width="20" height="28" rx="10" stroke="currentColor" strokeWidth="2" fill="none" />
      <path d="M12 2 A 10 10 0 0 1 22 12 L 12 12 Z" fill="currentColor" />
      <line x1="12" y1="2" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="2" />
    </svg>
  </MouseBadge>
);

const ScrollMouseIcon: React.FC = () => (
  <MouseBadge title="Mouse Scroll Wheel">
    <svg width="11" height="14" viewBox="0 0 24 32" style={{ display: 'block', color: 'var(--color-brand-base)' }} aria-hidden="true">
      <rect x="2" y="2" width="20" height="28" rx="10" stroke="currentColor" strokeWidth="2" fill="none" />
      <line x1="12" y1="2" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="2" />
      <rect x="10" y="4" width="4" height="6" rx="1" fill="currentColor" />
    </svg>
  </MouseBadge>
);

const PinchGestureIcon: React.FC = () => (
  <MouseBadge title="Trackpad Pinch Gesture">
    <svg width="11" height="14" viewBox="0 0 24 32" style={{ display: 'block', color: 'var(--color-brand-base)' }} aria-hidden="true">
      <rect x="2" y="5" width="20" height="22" rx="3" stroke="currentColor" strokeWidth="2" fill="none" />
      <line x1="2" y1="21" x2="22" y2="21" stroke="currentColor" strokeWidth="1" />
      <circle cx="7" cy="11" r="2" fill="currentColor" />
      <circle cx="17" cy="15" r="2" fill="currentColor" />
      <path d="M 9 12 L 11 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M 15 14 L 13 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  </MouseBadge>
);

const TouchDragIcon: React.FC = () => (
  <MouseBadge title="One-finger drag">
    <svg width="18" height="12" viewBox="0 0 30 20" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="8" cy="10" r="5" fill="var(--color-brand-base)" />
      <path d="M16 10 H27 M23 6 L27 10 L23 14" stroke="var(--color-brand-base)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </MouseBadge>
);

const TouchPinchIcon: React.FC = () => (
  <MouseBadge title="Two-finger pinch">
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="9" cy="15" r="3.2" fill="var(--color-brand-base)" />
      <circle cx="15" cy="9" r="3.2" fill="var(--color-brand-base)" />
      <path d="M5.5 18.5 L2 22 M2 17.5 V22 H6.5 M18.5 5.5 L22 2 M17.5 2 H22 V6.5" stroke="var(--color-brand-base)" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </MouseBadge>
);

const TouchTapIcon: React.FC = () => (
  <MouseBadge title="Tap">
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="12" cy="12" r="4" fill="var(--color-brand-base)" />
      <circle cx="12" cy="12" r="9" stroke="var(--color-brand-base)" strokeWidth="1.8" fill="none" opacity="0.5" />
    </svg>
  </MouseBadge>
);

/**
 * Which words to use: touch gestures or mouse actions, and the compact dock
 * (phones, small tablets) or the floating side panels (desktop, iPad landscape).
 */
const useInfoMode = () => {
  const touch = useMediaQuery('(hover: none) and (pointer: coarse)');
  const compact = useMediaQuery(COMPACT_LAYOUT_QUERY);
  return { touch, compact, Click: touch ? 'Tap' : 'Click' };
};

const ResetBadgeIcon: React.FC = () => (
  <MouseBadge title="Reset View Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-base)" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="12" cy="12" r="3" />
      <line x1="12" y1="2" x2="12" y2="7" />
      <line x1="12" y1="17" x2="12" y2="22" />
      <line x1="2" y1="12" x2="7" y2="12" />
      <line x1="17" y1="12" x2="22" y2="12" />
    </svg>
  </MouseBadge>
);

const BezierHandleIcon: React.FC = () => (
  <MouseBadge title="Bezier Control Handle">
    <svg width="15" height="11" viewBox="0 0 24 24" style={{ display: 'block' }} aria-hidden="true">
      <line x1="3" y1="12" x2="21" y2="12" stroke="var(--color-border-dark)" strokeWidth="2.0" strokeDasharray="3,2" />
      <circle cx="3" cy="12" r="3.0" fill="var(--color-text-main)" />
      <circle cx="21" cy="12" r="5.5" stroke="var(--color-brand-base)" strokeWidth="2.5" fill="transparent" />
      <circle cx="21" cy="12" r="2.5" fill="var(--color-brand-base)" />
    </svg>
  </MouseBadge>
);

const SnapBadgeIcon: React.FC = () => (
  <MouseBadge title="Snap to Grid Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--color-brand-base)" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <path d="M17 12c-1.1 0-2 .9-2 2v2h-1c-.55 0-1 .45-1 1v3c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-3c0-.55-.45-1-1-1h-1v-2c0-1.1-.9-2-2-2zm0 2c.55 0 1 .45 1 1v1h-2v-1c0-.55.45-1 1-1z" />
    </svg>
  </MouseBadge>
);

const KeyBadge: React.FC<{ children: React.ReactNode; title?: string }> = ({ children, title }) => (
  <MouseBadge title={title}>
    <span style={{
      fontSize: '11px',
      fontWeight: 700,
      lineHeight: 1,
      fontFamily: 'var(--font-mono)',
      color: 'var(--color-brand-base)',
    }}>
      {children}
    </span>
  </MouseBadge>
);

const CopyBadgeIcon: React.FC = () => (
  <MouseBadge title="Copy Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-base)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  </MouseBadge>
);

const SaveBadgeIcon: React.FC = () => (
  <MouseBadge title="Save Preset Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-base)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  </MouseBadge>
);

const TrashBadgeIcon: React.FC = () => (
  <MouseBadge title="Delete Preset Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-base)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  </MouseBadge>
);

const DragHandleBadgeIcon: React.FC = () => (
  <MouseBadge title="Panel Drag Handle">
    <svg width="18" height="12" viewBox="0 0 24 16" aria-hidden="true" style={{ display: 'block' }}>
      <line x1="4" y1="8" x2="20" y2="8" stroke="var(--color-brand-base)" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  </MouseBadge>
);

const ThemeBadgeIcon: React.FC = () => (
  <MouseBadge title="Theme Toggle Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-base)" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  </MouseBadge>
);

const SettingsBadgeIcon: React.FC = () => (
  <MouseBadge title="Settings Button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--color-brand-base)" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.73 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.49-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
    </svg>
  </MouseBadge>
);

const ProgressDotBadgeIcon: React.FC = () => (
  <MouseBadge title="Progress Dot">
    <svg width="18" height="12" viewBox="0 0 30 20" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M2 18 C 10 18, 14 2, 28 2" stroke="var(--color-border-dark)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="15" cy="10" r="4.5" fill="var(--color-brand-base)" />
    </svg>
  </MouseBadge>
);

// ── Shared layout pieces (keep every info view visually identical) ──

const infoCardStyle: React.CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  backgroundColor: 'var(--color-bg-card-subtle)',
  borderRadius: '12px',
  padding: '24px',
  marginTop: '16px',
};

const infoTextStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '13px',
  lineHeight: '1.6',
  fontFamily: 'var(--font-mono)',
  color: 'var(--color-text-body)',
};

const InfoSection: React.FC<{ title: string; first?: boolean; children: React.ReactNode }> = ({ title, first, children }) => (
  <div className="theme-settings-panel__section" style={first ? undefined : { marginTop: '24px' }}>
    <h2 className="theme-settings-panel__section-header">{title}</h2>
    <div style={infoCardStyle}>{children}</div>
  </div>
);

const InfoList: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ul style={{
    margin: 0,
    padding: 0,
    listStyle: 'none',
    fontSize: '13px',
    lineHeight: '1.8',
    fontFamily: 'var(--font-mono)',
    color: 'var(--color-text-body)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  }}>
    {children}
  </ul>
);

const InfoItem: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
    <span style={{ color: 'var(--color-brand-base)', userSelect: 'none' }}>•</span>
    <div>
      <strong>{label}</strong>: {children}
    </div>
  </li>
);

const Code: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <code style={{
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--color-brand-base)',
    backgroundColor: 'var(--color-brand-wash)',
    borderRadius: '6px',
    padding: '1px 6px',
    whiteSpace: 'nowrap',
  }}>
    {children}
  </code>
);

// ── Welcome: cute quick-start tiles ──

const StepIconWrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: 'var(--color-brand-wash)',
    border: '1px solid rgba(var(--color-brand-base-rgb), 0.15)',
    color: 'var(--color-brand-base)',
  }}>
    {children}
  </span>
);

const StepPickIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

const StepShapeIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ overflow: 'visible' }}>
    <line x1="4" y1="20" x2="9" y2="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2,2" />
    <line x1="20" y1="4" x2="15" y2="18" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2,2" />
    <path d="M4 20 C 9 6, 15 18, 20 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="9" cy="6" r="2.2" fill="currentColor" />
    <circle cx="15" cy="18" r="2.2" fill="currentColor" />
  </svg>
);

const StepPlayIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" />
  </svg>
);

const StepCopyIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const SparkleIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2l2.1 6.4L20.5 10l-6.4 2.1L12 18.5l-2.1-6.4L3.5 10l6.4-1.6z" />
    <path d="M19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" opacity="0.6" />
  </svg>
);

const quickSteps = (compact: boolean): { icon: React.ReactNode; title: string; text: string }[] => [
  { icon: <StepPickIcon />,  title: 'Pick a preset',   text: compact ? 'Start from a classic easing in the Presets tab.' : 'Start from a classic easing in the left panel.' },
  { icon: <StepShapeIcon />, title: 'Shape the curve', text: 'Drag the two handles until it feels right.' },
  { icon: <StepPlayIcon />,  title: 'Watch it move',   text: compact ? 'The Motion tab replays your curve on loop.' : 'The right panels replay your curve on loop.' },
  { icon: <StepCopyIcon />,  title: 'Copy & ship',     text: compact ? 'Copy the values from the bottom of the dock.' : 'Grab the values from the bottom bar.' },
];

const WelcomeView: React.FC = () => {
  const { compact } = useInfoMode();
  return (
  <div className="theme-settings-panel">
    <h1 className="theme-settings-panel__title">Welcome</h1>
    <div className="theme-settings-panel__body">
      <div style={infoCardStyle}>
        <p style={infoTextStyle}>
          Hey there! Welcome to Curved Motion, your interactive playground for designing smooth Bezier curves. Drag the handles, adjust the duration, and watch your animations come to life in real-time. Save your favorites as presets to reuse them anytime. Have fun playing with motion!
        </p>
      </div>

      <div className="theme-settings-panel__section" style={{ marginTop: '24px' }}>
        <h2 className="theme-settings-panel__section-header">Quick Start</h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          marginTop: '16px',
        }}>
          {quickSteps(compact).map((step, i) => (
            <div
              key={step.title}
              style={{
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                backgroundColor: 'var(--color-bg-card-subtle)',
                borderRadius: '12px',
                padding: '16px',
              }}
            >
              <StepIconWrap>{step.icon}</StepIconWrap>
              <div style={{ minWidth: 0 }}>
                <div style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--color-text-main)',
                  marginBottom: '2px',
                }}>
                  <span style={{ color: 'var(--color-brand-base)', marginRight: '6px' }}>{i + 1}.</span>
                  {step.title}
                </div>
                <p style={{ ...infoTextStyle, fontSize: '12px', lineHeight: '1.5' }}>{step.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="theme-settings-panel__section" style={{ marginTop: '24px' }}>
        <h2 className="theme-settings-panel__section-header">Good to Know</h2>
        <div style={{ ...infoCardStyle, display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <span style={{ color: 'var(--color-brand-base)', flexShrink: 0, marginTop: '2px' }}><SparkleIcon /></span>
          <p style={infoTextStyle}>
            Everything you save stays in this browser: custom presets, copy format, snap steps, accent color and theme are all remembered for next time. You can reset settings or clear your presets in Settings → General → Data. Use the tabs to learn about each part of the app.
          </p>
        </div>
      </div>
    </div>
  </div>
  );
};

const CanvasView: React.FC = () => {
  const { touch, compact, Click } = useInfoMode();
  return (
  <div className="theme-settings-panel">
    <h1 className="theme-settings-panel__title">Canvas Information</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Navigation" first>
        <InfoList>
          <InfoItem label="Panning">
            {touch
              ? <>Drag any empty spot of the canvas with one finger <TouchDragIcon /> to move around.</>
              : <>You can pan around the canvas using <LeftMouseIcon /> or <RightMouseIcon />. Just hold and drag.</>}
          </InfoItem>
          <InfoItem label="Zooming">
            {touch
              ? <>Pinch with two fingers <TouchPinchIcon /> to zoom in and out of the grid, anywhere from 0.5× to 5×. The zoom stays centered between your fingers.</>
              : <>Use your mouse scroll wheel <ScrollMouseIcon /> or <PinchGestureIcon /> to zoom in and out of the grid, anywhere from 0.5× to 5×.</>}
          </InfoItem>
          <InfoItem label="Reset View">
            {Click} the <ResetBadgeIcon />{compact ? ' in the corner of the canvas' : ''} to instantly reset the pan offset and zoom level. It glows whenever the view has moved away from its default.
          </InfoItem>
        </InfoList>
      </InfoSection>

      <InfoSection title="Curve">
        <InfoList>
          <InfoItem label="Control Handles">
            {touch
              ? <>Drag a handle <BezierHandleIcon /> with your finger to shape the velocity curve. You don't have to hit it exactly: each handle has a larger touch area than it shows, and the coordinate label floats above your finger so it stays readable.</>
              : <>Drag the handle endpoints <BezierHandleIcon /> to shape the velocity curve. A small label shows the exact coordinates while you hover or drag.</>}
          </InfoItem>
          <InfoItem label="Axes">
            The horizontal axis is time and the vertical axis is progress. Handles can't leave the 0–1 time range, but they can go above 1 or below 0 for overshoot and anticipation effects.
          </InfoItem>
          <InfoItem label="Progress Dot">
            The moving dot <ProgressDotBadgeIcon /> rides along the curve in sync with the preview panels, so you can see where the motion speeds up and slows down.
          </InfoItem>
          <InfoItem label="Grid Snapping">
            Align handles cleanly to standard intervals by toggling <SnapBadgeIcon />{compact ? ', next to the reset button' : ''}. Change the step size (0.5 down to 0.025) in Settings <SettingsBadgeIcon /> → General.
          </InfoItem>
        </InfoList>
      </InfoSection>
    </div>
  </div>
  );
};

const PresetsView: React.FC = () => {
  const { touch, compact, Click } = useInfoMode();
  return (
  <div className="theme-settings-panel">
    <h1 className="theme-settings-panel__title">Presets Information</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Using Presets" first>
        <InfoList>
          <InfoItem label="Apply">
            {compact
              ? <>{Click} any preset in the Presets tab of the dock to load its curve. Scroll the list to see them all; each card shows a mini preview of the curve and its four values.</>
              : <>{Click} any preset in the left panel to load its curve. Each row shows a mini preview of the curve and its four values.</>}
          </InfoItem>
          <InfoItem label="Built-in">
            Twelve classics are always available, from <Code>Linear</Code> and <Code>Ease-In-Out</Code> to playful ones like <Code>Overshoot</Code>, <Code>Glitch</Code> and <Code>Bounce</Code>. They can't be deleted.
          </InfoItem>
          <InfoItem label="Selection">
            The highlight follows the active preset. As soon as you move a handle or edit a value, the curve no longer matches, so the highlight clears.
          </InfoItem>
        </InfoList>
      </InfoSection>

      <InfoSection title="Custom Presets">
        <InfoList>
          <InfoItem label="Saving">
            {touch
              ? <>Tap <SaveBadgeIcon />{compact ? ' next to the dock tabs' : ' in the bottom bar'}, give your curve a name, then tap Save (or Done on the keyboard). Tap Cancel or anywhere outside the sheet to back out.</>
              : <>Click <SaveBadgeIcon /> in the bottom bar, give your curve a name, then press <KeyBadge title="Enter key">Enter</KeyBadge> to save or <KeyBadge title="Escape key">Esc</KeyBadge> to cancel.</>}
          </InfoItem>
          <InfoItem label="No Duplicates">
            The save button is disabled when a preset with the exact same values already exists.
          </InfoItem>
          <InfoItem label="Deleting">
            {compact
              ? <>Select one of your own presets, then tap <TrashBadgeIcon /> on its card. The button only appears on the selected card, so a stray tap can't delete anything.</>
              : <>Remove one of your own presets with <TrashBadgeIcon /> next to its name.</>}
          </InfoItem>
          <InfoItem label="Storage">
            Custom presets are stored in this browser, so they're still here after a reload. Clearing site data will remove them.
          </InfoItem>
        </InfoList>
      </InfoSection>
    </div>
  </div>
  );
};

const AnimationView: React.FC = () => {
  const { touch, compact } = useInfoMode();
  return (
  <div className="theme-settings-panel">
    <h1 className="theme-settings-panel__title">Animation Information</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Duration" first>
        <InfoList>
          <InfoItem label="Slider">
            Drag the Duration slider{compact ? ' in the Motion tab' : ''} to set how long one pass takes, from 0.1s up to 10s.
          </InfoItem>
          <InfoItem label="Exact Value">
            {touch
              ? <>Tap the seconds pill to type a value, then tap Done on the keyboard to apply it. A comma works as the decimal point too.</>
              : <>Click the seconds pill to type a value, then press <KeyBadge title="Enter key">Enter</KeyBadge> to apply or <KeyBadge title="Escape key">Esc</KeyBadge> to cancel.</>}
          </InfoItem>
          <InfoItem label="Looping">
            By default the preview plays forward, pauses, plays backward and repeats, so you can judge both directions. Switch to restart-only or change the pause length in Settings <SettingsBadgeIcon /> → General → Animation.
          </InfoItem>
        </InfoList>
      </InfoSection>

      <InfoSection title="Preview Panels">
        <InfoList>
          {compact && (
            <InfoItem label="Where">
              On this screen size the three previews sit side by side in the Motion tab of the dock.
            </InfoItem>
          )}
          <InfoItem label="Translate X">
            A pill slides across its track, showing how position changes over time.
          </InfoItem>
          <InfoItem label="Scale">
            A circle shrinks and grows. Overshooting curves push it past its normal size.
          </InfoItem>
          <InfoItem label="Opacity">
            A pill fades out and back in, which is handy for tuning fades and reveals.
          </InfoItem>
          <InfoItem label="Live Updates">
            Every panel reacts instantly while you drag handles or change the duration.
          </InfoItem>
        </InfoList>
      </InfoSection>
    </div>
  </div>
  );
};

const ExportView: React.FC = () => {
  const { touch, compact, Click } = useInfoMode();
  return (
  <div className="theme-settings-panel">
    <h1 className="theme-settings-panel__title">Export Information</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Curve Values" first>
        <InfoList>
          <InfoItem label="Editing">
            The four boxes {compact ? 'at the bottom of the dock' : 'in the bottom bar'} are <Code>x1, y1, x2, y2</Code>. {touch
              ? <>Tap one, type a number and tap Done.</>
              : <>Click one, type a number and press <KeyBadge title="Enter key">Enter</KeyBadge>.</>} Invalid input reverts to the previous value.
          </InfoItem>
          <InfoItem label="Limits">
            X values are kept between 0 and 1. Y values can range from -10 to 10.
          </InfoItem>
          <InfoItem label="Highlighting">
            {touch ? 'While you drag' : 'When you hover or drag'} a handle <BezierHandleIcon />, its two matching boxes light up.
          </InfoItem>
        </InfoList>
      </InfoSection>

      <InfoSection title="Copying">
        <InfoList>
          <InfoItem label="Copy">
            {Click} <CopyBadgeIcon /> to copy the curve to your clipboard. The icon turns into a check mark once it's copied.
          </InfoItem>
          <InfoItem label="Formats">
            Choose the output in Settings <SettingsBadgeIcon /> → General: CSS <Code>cubic-bezier(0.42, 0, 0.58, 1)</Code>, Plaintext, Float <Code>0.42f</Code>, Space-separated or Array <Code>[0.42, 0, 0.58, 1]</Code>.
          </InfoItem>
          <InfoItem label="Custom Template">
            Build your own format by filling in a prefix, the three separators and a suffix around the values. A live preview shows exactly what will be copied.
          </InfoItem>
          <InfoItem label="No Spaces">
            Turn this on to remove the spaces after commas. Values are rounded to two decimals by default; pick 3 or 4 under Decimal Places.
          </InfoItem>
        </InfoList>
      </InfoSection>
    </div>
  </div>
  );
};

const InterfaceView: React.FC = () => {
  const { touch, compact, Click } = useInfoMode();
  return (
  <div className="theme-settings-panel">
    <h1 className="theme-settings-panel__title">Interface Information</h1>
    <div className="theme-settings-panel__body">
      {compact ? (
        <InfoSection title="The Dock" first>
          <InfoList>
            <InfoItem label="Tabs">
              {Click} Presets or Motion at the top of the dock to switch what it shows.
            </InfoItem>
            <InfoItem label="Fold Away">
              Swipe the dock down, or {Click.toLowerCase()} its chevron, to give the curve the whole screen. Swipe up or {Click.toLowerCase()} a tab <TouchTapIcon /> to bring it back. The dock remembers how you left it.
            </InfoItem>
            <InfoItem label="Always There">
              The curve values, copy button and save button stay visible even while the dock is folded.
            </InfoItem>
            <InfoItem label="Landscape">
              Turn your phone sideways and the dock moves beside the canvas, so the curve keeps its full height.
            </InfoItem>
          </InfoList>
        </InfoSection>
      ) : (
        <InfoSection title="Panels" first>
          <InfoList>
            <InfoItem label="Moving">
              Grab the bar <DragHandleBadgeIcon /> at the top of any panel and drag it anywhere on screen.
            </InfoItem>
            <InfoItem label="Snap Back">
              Drop a panel near its original spot (shown as a glowing outline) and it springs back into place. Resizing the window also returns panels home.
            </InfoItem>
          </InfoList>
        </InfoSection>
      )}

      <InfoSection title="Appearance">
        <InfoList>
          <InfoItem label="Light & Dark">
            Switch themes with <ThemeBadgeIcon /> {compact ? 'in the top bar' : 'in the top-right corner'}, or in Settings <SettingsBadgeIcon /> → Themes.
          </InfoItem>
          <InfoItem label="Accent Color">
            Pick a different accent color in Settings → Themes to recolor the whole interface. Interface Style can also follow your system's light or dark setting.
          </InfoItem>
        </InfoList>
      </InfoSection>

      {touch ? (
        <InfoSection title="Touch">
          <InfoList>
            <InfoItem label="Close">
              Tap Done, Cancel or anywhere outside a sheet to close it.
            </InfoItem>
            <InfoItem label="Confirm">
              Tap Done on the keyboard to commit any value you are typing.
            </InfoItem>
            <InfoItem label="Haptics">
              On phones that support vibration, you'll feel a light tick when a handle snaps to the grid, when you pick or save a preset, and when the dock opens or closes.
            </InfoItem>
          </InfoList>
        </InfoSection>
      ) : (
        <InfoSection title="Shortcuts">
          <InfoList>
            <InfoItem label="Close">
              Press <KeyBadge title="Escape key">Esc</KeyBadge> or click outside a dialog to close it.
            </InfoItem>
            <InfoItem label="Confirm">
              Press <KeyBadge title="Enter key">Enter</KeyBadge> to commit any value you are typing.
            </InfoItem>
            <InfoItem label="Handles">
              Focus a handle with <KeyBadge title="Tab key">Tab</KeyBadge> and nudge it with the arrow keys; hold <KeyBadge title="Shift key">Shift</KeyBadge> for bigger steps.
            </InfoItem>
          </InfoList>
        </InfoSection>
      )}
    </div>
  </div>
  );
};

const AnimationIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polygon points="10 8 16 12 10 16 10 8" />
  </svg>
);

const ExportIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
  </svg>
);

const InterfaceIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </svg>
);

const INFO_CATEGORIES: { id: InfoCategoryId; label: string; icon: React.ReactNode; component: React.FC }[] = [
  { id: 'welcome', label: 'Welcome', icon: <WelcomeIcon />, component: WelcomeView },
  { id: 'canvas', label: 'Canvas', icon: <CanvasIcon />, component: CanvasView },
  { id: 'presets', label: 'Presets', icon: <PresetsIcon />, component: PresetsView },
  { id: 'animation', label: 'Animation', icon: <AnimationIcon />, component: AnimationView },
  { id: 'export', label: 'Export', icon: <ExportIcon />, component: ExportView },
  { id: 'interface', label: 'Interface', icon: <InterfaceIcon />, component: InterfaceView },
];

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  const modalRef = useFocusTrap(isOpen);
  const navRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [activeTab, setActiveTab] = useState<InfoCategoryId>('welcome');
  const [pill, setPill] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [pillReady, setPillReady] = useState(false);
  const clickStartedOnBackdropRef = useRef(false);

  // Escape key handler to close the modal
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Handle sliding tab indicator pill positioning
  useEffect(() => {
    if (!isOpen || !activeTab) return;

    const updatePill = () => {
      const navEl = navRef.current;
      const itemEl = itemRefs.current.get(activeTab);
      if (!navEl || !itemEl) return;

      const navRect = navEl.getBoundingClientRect();
      const itemRect = itemEl.getBoundingClientRect();

      const top = itemRect.top - navRect.top;
      const left = itemRect.left - navRect.left;
      const width = itemRect.width;
      const height = itemRect.height;

      setPill({ top, left, width, height });
    };

    updatePill();

    const animId = requestAnimationFrame(() => setPillReady(true));
    window.addEventListener('resize', updatePill);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', updatePill);
    };
  }, [activeTab, isOpen]);

  // Reset tab indicator animation state on modal close
  useEffect(() => {
    if (!isOpen) {
      setPillReady(false);
      setPill(null);
      setActiveTab('welcome');
    }
  }, [isOpen]);

  const handleBackdropMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      clickStartedOnBackdropRef.current = true;
    } else {
      clickStartedOnBackdropRef.current = false;
    }
  };

  const handleBackdropMouseUp = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && clickStartedOnBackdropRef.current) {
      onClose();
    }
    clickStartedOnBackdropRef.current = false;
  };

  if (!isOpen) return null;

  const ActiveComponent = (INFO_CATEGORIES.find((c) => c.id === activeTab) ?? INFO_CATEGORIES[0]).component;

  return (
    <div 
      className="settings-backdrop" 
      onMouseDown={handleBackdropMouseDown} 
      onMouseUp={handleBackdropMouseUp}
    >
      <div
        className="settings-modal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-heading"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <aside className="settings-sidebar">
          <h2 id="info-heading" className="settings-sidebar__title">Information</h2>
          <nav className="settings-nav" ref={navRef} aria-label="Information Categories">
            {pill && (
              <div
                className="settings-nav__pill"
                style={{
                  top: pill.top,
                  left: pill.left,
                  width: pill.width,
                  height: pill.height,
                  transition: pillReady ? 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                }}
              />
            )}
            {INFO_CATEGORIES.map((category) => {
              const isActive = category.id === activeTab;
              return (
                <button
                  key={category.id}
                  ref={(el) => {
                    if (el) itemRefs.current.set(category.id, el);
                    else itemRefs.current.delete(category.id);
                  }}
                  className={`settings-nav-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(category.id)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {category.icon && <span className="settings-nav-icon">{category.icon}</span>}
                  <span className="settings-nav-label">{category.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="settings-content">
          <ActiveComponent />
          <button className="settings-close-btn" onClick={onClose} aria-label="Close Information">
            Done
          </button>
        </main>
      </div>
    </div>
  );
};

export default InfoModal;
