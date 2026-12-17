import React, { useState } from 'react';
import { PlaygroundProvider, usePlayground } from '../context/PlaygroundContext';
import BackgroundGrid from '../components/ui/BackgroundGrid';
import BezierCurve from '../components/ui/BezierCurve';
import SaveModal from '../components/ui/SaveModal';
import SettingsModal from '../components/ui/SettingsModal';
import InfoModal from '../components/ui/InfoModal';
import ClickRayEffect from '../components/ClickRayEffect/ClickRayEffect';
import WideLayout from '../components/layout/WideLayout';
import CompactLayout from '../components/layout/CompactLayout';
import { useMediaQuery } from '../hooks';
import { COMPACT_LAYOUT_QUERY } from '../constants';
import type { SettingsCategoryId } from '../types/settings';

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

/** Modals and the click effect – the only page-level pieces that read app state. */
const Overlays: React.FC = () => {
  const { isSettingsModalOpen, setSettingsModalOpen, isInfoModalOpen, setInfoModalOpen, clickEffect } = usePlayground();
  const [activeTab, setActiveTab] = useState<SettingsCategoryId>('general');

  return (
    <>
      {/* Click burst effect – can be turned off in Settings → General */}
      {clickEffect && <ClickRayEffect />}

      <SaveModal />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <InfoModal
        isOpen={isInfoModalOpen}
        onClose={() => setInfoModalOpen(false)}
      />
    </>
  );
};

const PlaygroundInner: React.FC = () => {
  const compact = useMediaQuery(COMPACT_LAYOUT_QUERY);

  return (
    <div className={`playground ${compact ? 'playground--compact' : 'playground--wide'}`}>
      {/* Full-page dot-grid background (canvas) */}
      <BackgroundGrid />

      {/* Interactive bezier curve (above background, below panels) */}
      <BezierCurve />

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
