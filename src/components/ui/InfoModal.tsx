import React, { useEffect, useState, useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useMediaQuery } from '../../hooks';
import { useScrollTabs } from '../../hooks/useScrollTabs';
import TabSections from './TabSections';
import { COMPACT_LAYOUT_QUERY } from '../../constants';
import { CopyIcon, MagnetIcon, PanelsIcon, RecenterIcon, SlidersIcon, TrashIcon } from './icons';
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

/** A control's own icon, exactly as it appears in the toolbar. */
const IconBadge: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <MouseBadge title={title}><span style={{ display: 'flex', color: 'var(--color-brand-ink)' }}>{children}</span></MouseBadge>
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

const ResetBadgeIcon: React.FC = () => <IconBadge title="Reset view"><RecenterIcon size={13} /></IconBadge>;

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

const SnapBadgeIcon: React.FC = () => <IconBadge title="Snap to grid"><MagnetIcon size={13} /></IconBadge>;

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

const CopyBadgeIcon: React.FC = () => <IconBadge title="Copy"><CopyIcon size={13} /></IconBadge>;

const PanelsBadgeIcon: React.FC = () => <IconBadge title="Hide panels"><PanelsIcon size={13} /></IconBadge>;

const TrashBadgeIcon: React.FC = () => <IconBadge title="Delete preset"><TrashIcon size={13} /></IconBadge>;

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

const SettingsBadgeIcon: React.FC = () => <IconBadge title="Settings"><SlidersIcon size={13} /></IconBadge>;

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
  padding: 'clamp(16px, 4vw, 24px)',
  marginTop: '12px',
};

const infoTextStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '14px',
  lineHeight: '1.6',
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
    fontSize: '14px',
    lineHeight: '1.7',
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
  { icon: <StepPlayIcon />,  title: 'Watch it move',   text: compact ? 'The bar under the name replays your curve on loop.' : 'The Motion panel replays your curve on loop.' },
  { icon: <StepCopyIcon />,  title: 'Copy & ship',     text: 'Press Copy and paste it into your code.' },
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
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--color-text-main)',
                  marginBottom: '2px',
                }}>
                  <span style={{ color: 'var(--color-brand-base)', marginRight: '6px' }}>{i + 1}.</span>
                  {step.title}
                </div>
                <p style={{ ...infoTextStyle, fontSize: '13px', lineHeight: '1.5' }}>{step.text}</p>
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
    <h1 className="theme-settings-panel__title">Canvas</h1>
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
            {compact
              ? <>{Click} <ResetBadgeIcon /> Reset view to go back to the default position and zoom. It shows up at the top once you have moved the view.</>
              : <>{Click} <ResetBadgeIcon /> in the bottom bar to go back to the default position and zoom. It glows once you have moved the view.</>}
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
            The moving dot <ProgressDotBadgeIcon /> rides along the curve in sync with the previews, so you can see where the motion speeds up and slows down.
          </InfoItem>
          <InfoItem label="Grid Snapping">
            Align handles cleanly to standard intervals by turning on <SnapBadgeIcon /> {compact ? 'Snap at the top right' : 'in the bottom bar'}. Change the step size (0.5 down to 0.025) in Settings <SettingsBadgeIcon /> → General.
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
    <h1 className="theme-settings-panel__title">Presets</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Using Presets" first>
        <InfoList>
          <InfoItem label="Apply">
            {compact
              ? <>{Click} any preset in the Presets tab of the dock to load its curve. Swipe the row to see them all; each one is drawn as its own curve.</>
              : <>{Click} any preset in the left panel to load its curve. Each one is drawn as its own curve; point at it to see its four values.</>}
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
              ? <>Change a curve and a Save button appears next to its name. Tap it, name your curve, then tap Save (or Done on the keyboard). Tap Cancel or anywhere outside the sheet to back out.</>
              : <>Change a curve and a Save button appears next to its name. Click it, name your curve, then press <KeyBadge title="Enter key">Enter</KeyBadge> to save or <KeyBadge title="Escape key">Esc</KeyBadge> to cancel.</>}
          </InfoItem>
          <InfoItem label="No Duplicates">
            Save only shows up while no preset has exactly the same values.
          </InfoItem>
          <InfoItem label="Deleting">
            {compact
              ? <>Select one of your own presets, then tap <TrashBadgeIcon /> in its corner. The button only appears on the selected preset, so a stray tap can't delete anything.</>
              : <>Point at one of your own presets and click <TrashBadgeIcon /> in its corner.</>}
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
    <h1 className="theme-settings-panel__title">Animation</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Duration" first>
        <InfoList>
          <InfoItem label="Slider">
            Drag the Duration slider{compact ? ' in the Motion tab' : ''} to set how long one pass takes, from 0.1s up to 10s. Steps are finest below one second, where most interface motion lives.
          </InfoItem>
          <InfoItem label="Exact Value">
            {touch
              ? <>Tap the seconds to type a value, then tap Done on the keyboard to apply it. A comma works as the decimal point too.</>
              : <>Click the seconds to type a value, then press <KeyBadge title="Enter key">Enter</KeyBadge> to apply or <KeyBadge title="Escape key">Esc</KeyBadge> to cancel.</>}
          </InfoItem>
          <InfoItem label="Looping">
            By default the preview plays forward, pauses, plays backward and repeats, so you can judge both directions. Switch to restart-only or change the pause length in Settings <SettingsBadgeIcon /> → General → Animation.
          </InfoItem>
        </InfoList>
      </InfoSection>

      <InfoSection title="Previews">
        <InfoList>
          {compact && (
            <InfoItem label="Where">
              Position is always visible under the curve's name. Scale and opacity are in the Motion tab.
            </InfoItem>
          )}
          <InfoItem label="Position">
            A dot runs from the start mark to the end mark. Overshooting curves carry it past them.
          </InfoItem>
          <InfoItem label="Scale">
            A circle shrinks and grows. Overshooting curves push it past its normal size.
          </InfoItem>
          <InfoItem label="Opacity">
            A block fades out and back in, which is handy for tuning fades and reveals.
          </InfoItem>
          <InfoItem label="Live Updates">
            Every preview reacts instantly while you drag handles or change the duration.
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
    <h1 className="theme-settings-panel__title">Export</h1>
    <div className="theme-settings-panel__body">
      <InfoSection title="Curve Values" first>
        <InfoList>
          <InfoItem label="Editing">
            The four fields {compact ? 'in the Values tab' : 'in the bottom bar'} are <Code>x1, y1, x2, y2</Code>, two for each handle. {touch
              ? <>Tap one, type a number and tap Done.</>
              : <>Click one, type a number and press <KeyBadge title="Enter key">Enter</KeyBadge>.</>} Invalid input reverts to the previous value.
          </InfoItem>
          <InfoItem label="Limits">
            X values are kept between 0 and 1. Y values can range from -10 to 10.
          </InfoItem>
          <InfoItem label="Highlighting">
            {touch ? 'While you drag' : 'When you hover or drag'} a handle <BezierHandleIcon />, its two matching fields light up.
          </InfoItem>
        </InfoList>
      </InfoSection>

      <InfoSection title="Copying">
        <InfoList>
          <InfoItem label="Copy">
            {Click} <CopyBadgeIcon /> Copy to put the curve on your clipboard. The button says Copied once it's there.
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
    <h1 className="theme-settings-panel__title">Interface</h1>
    <div className="theme-settings-panel__body">
      {compact ? (
        <InfoSection title="The Dock" first>
          <InfoList>
            <InfoItem label="Tabs">
              {Click} Presets, Motion or Values at the bottom to switch what the dock shows.
            </InfoItem>
            <InfoItem label="Fold Away">
              Swipe the dock down, or {Click.toLowerCase()} the open tab again, to give the curve more room. Swipe up or {Click.toLowerCase()} a tab <TouchTapIcon /> to bring it back. The dock remembers how you left it.
            </InfoItem>
            <InfoItem label="Always There">
              The curve's name, its motion and the Copy button stay visible even while the dock is folded.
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
            <InfoItem label="Open Canvas">
              Hide both panels with <PanelsBadgeIcon /> in the bottom bar when you want the canvas to yourself.
            </InfoItem>
          </InfoList>
        </InfoSection>
      )}

      <InfoSection title="Appearance">
        <InfoList>
          <InfoItem label="Light & Dark">
            Switch themes {compact ? 'from the menu behind the logo' : <>with <ThemeBadgeIcon /> in the top-right corner</>}, or in Settings <SettingsBadgeIcon /> → Themes.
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
  const { scrollerRef, pickTab } = useScrollTabs(activeTab, setActiveTab, isOpen);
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

      // Offsets, not client rects: the tabs scroll sideways on phones
      setPill({ top: itemEl.offsetTop, left: itemEl.offsetLeft, width: itemEl.offsetWidth, height: itemEl.offsetHeight });
    };

    updatePill();
    // Phones: keep the selected tab in the middle of the tab row
    const nav = navRef.current;
    const item = itemRefs.current.get(activeTab);
    if (nav && item) {
      nav.scrollTo({ left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' });
    }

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
          <h2 id="info-heading" className="settings-sidebar__title">How it works</h2>
          <nav className="settings-nav" ref={navRef} aria-label="Topics">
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
                  onClick={() => pickTab(category.id)}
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
          <div className="settings-scroll" ref={scrollerRef}>
            <TabSections tabs={INFO_CATEGORIES} />
          </div>
          <button className="settings-close-btn" onClick={onClose} aria-label="Close help">
            Done
          </button>
        </main>
      </div>
    </div>
  );
};

export default InfoModal;
