import React from 'react';
import { PlaygroundProvider, usePlayground } from '../context/PlaygroundContext';
import BackgroundGrid from '../components/ui/BackgroundGrid';
import EasingCanvas from '../components/ui/EasingCanvas';
import SaveModal from '../components/ui/SaveModal';
import SettingsModal from '../components/ui/SettingsModal';
import InfoModal from '../components/ui/InfoModal';
import LibraryModal from '../components/ui/LibraryModal';
import UndoNotice from '../components/ui/UndoNotice';
import ClickRayEffect from '../components/ClickRayEffect/ClickRayEffect';
import WideLayout from '../components/layout/WideLayout';
import CompactLayout from '../components/layout/CompactLayout';
import { useMediaQuery } from '../hooks';
import { COMPACT_LAYOUT_QUERY } from '../constants';

// ─────────────────────────────────────────────
//  PlaygroundPage – assembles the editor UI.
//
//  The canvas (grid + curve) is shared; the chrome around it switches
//  between a wide layout (floating panels) and a compact, touch-first
//  layout (top bar + bottom dock) by available space – not by device.
//
//  Nothing at this level subscribes to fast-changing state, so dragging,
//  panning or animating never re-renders the page shell.
// ─────────────────────────────────────────────

/** Windows, the undo notice and the click effect. Each window renders nothing until it is opened. */
const Overlays: React.FC = () => {
  const { clickEffect } = usePlayground();
  return (
    <>
      {clickEffect && <ClickRayEffect />}
      <SaveModal />
      <SettingsModal />
      <InfoModal />
      <LibraryModal />
      <UndoNotice />
    </>
  );
};

const PlaygroundInner: React.FC = () => {
  const compact = useMediaQuery(COMPACT_LAYOUT_QUERY);

  return (
    <div className={`playground ${compact ? 'playground--compact' : 'playground--wide'}`}>
      {/* Full-page dot-grid background (canvas) */}
      <BackgroundGrid />

      {/* The line and its handles (above background, below panels) */}
      <EasingCanvas />

      {compact ? <CompactLayout /> : <WideLayout />}

      <Overlays />
    </div>
  );
};

const PlaygroundPage: React.FC = () => (
  <PlaygroundProvider>
    <PlaygroundInner />
  </PlaygroundProvider>
);

export default PlaygroundPage;
