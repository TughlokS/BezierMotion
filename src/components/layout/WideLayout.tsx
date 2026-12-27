import React, { useEffect, useState } from 'react';
import StageFrame from './StageFrame';
import ThemeToggle from '../ui/ThemeToggle';
import { InfoButton, ResetViewButton, SettingsButton, SnapButton } from '../ui/TopControls';
import PresetsPanel from '../ui/PresetsPanel';
import MotionPanel from '../ui/MotionPanel';
import EasingTitle from '../ui/EasingTitle';
import TypeSwitch from '../ui/TypeSwitch';
import ValuesBar from '../ui/ValuesBar';
import DraggablePanel from '../ui/DraggablePanel';
import { CurveLogoIcon, PanelsIcon } from '../ui/icons';
import { APP_NAME } from '../../constants';
import { storage } from '../../utils/storage';

// ─────────────────────────────────────────────
//  WideLayout – laptops, desktops and large tablets in landscape.
//
//  The canvas is the page. One panel floats on each side (same width, so the
//  curve stays centred under its title), everything you act with sits in one
//  bar below, and both panels can be hidden for a fully open canvas.
// ─────────────────────────────────────────────

const PANELS_KEY = 'bezierMotion.panelsHidden';

const WideLayout: React.FC = () => {
  const [hidden, setHidden] = useState(() => storage.get(PANELS_KEY) === '1');
  useEffect(() => { storage.set(PANELS_KEY, hidden ? '1' : '0'); }, [hidden]);

  return (
    <>
      <StageFrame className={`wide-stage${hidden ? ' wide-stage--open' : ''}`} />

      <div className="wide-brand">
        <CurveLogoIcon />
        <span>{APP_NAME}</span>
      </div>

      <div className="wide-head">
        <TypeSwitch />
        <div className="wide-title"><EasingTitle /></div>
      </div>

      <div className="toolbar wide-app" role="toolbar" aria-label="App">
        <InfoButton />
        <SettingsButton />
        <ThemeToggle />
      </div>

      <DraggablePanel id="presets" className={`side-panel side-panel--left${hidden ? ' is-hidden' : ''}`}>
        <PresetsPanel />
      </DraggablePanel>

      <DraggablePanel id="motion" className={`side-panel side-panel--right${hidden ? ' is-hidden' : ''}`} centerY>
        <MotionPanel />
      </DraggablePanel>

      <div className="toolbar wide-bar">
        <button
          type="button"
          className={`icon-btn${hidden ? ' is-on' : ''}`}
          aria-label="Hide panels"
          aria-pressed={hidden}
          title={hidden ? 'Show panels' : 'Hide panels'}
          onClick={() => setHidden(!hidden)}
        >
          <PanelsIcon />
        </button>
        <ResetViewButton />
        <SnapButton />
        <span className="toolbar__divider" aria-hidden="true" />
        <ValuesBar />
      </div>
    </>
  );
};

export default WideLayout;
