import React from 'react';
import StageFrame from './StageFrame';
import Navbar from '../ui/Navbar';
import ThemeToggle from '../ui/ThemeToggle';
import TopControls from '../ui/TopControls';
import PresetsPanel from '../ui/PresetsPanel';
import DurationPanel from '../ui/DurationPanel';
import TranslatePanel from '../ui/TranslatePanel';
import ScalePanel from '../ui/ScalePanel';
import OpacityPanel from '../ui/OpacityPanel';
import CurveValuesBar from '../ui/CurveValuesBar';
import SaveButton from '../ui/SaveButton';
import DraggablePanel from '../ui/DraggablePanel';

// ─────────────────────────────────────────────
//  WideLayout – laptops, desktops and large tablets in landscape.
//  Floating panels around the canvas; the stage is the open area between
//  them, so the curve is fitted to whatever room the window leaves.
// ─────────────────────────────────────────────

const WideLayout: React.FC = () => (
  <>
    {/* Open canvas area between the panels (the curve is fitted inside it) */}
    <StageFrame className="wide-stage" />

    {/* Top-left: navigation */}
    <Navbar />

    {/* Top-right: Theme toggle */}
    <ThemeToggle />

    {/* Left: preset list – independently draggable */}
    <DraggablePanel id="presets" className="draggable-panel--presets" centerY>
      <PresetsPanel />
    </DraggablePanel>

    {/* Right: animation preview panels – grouped in a flex column for
        consistent spacing; each is still independently draggable. */}
    <div className="right-panels" id="right-panels">
      <DraggablePanel id="duration">
        <DurationPanel />
      </DraggablePanel>

      <DraggablePanel id="translate">
        <TranslatePanel />
      </DraggablePanel>

      <DraggablePanel id="scale">
        <ScalePanel />
      </DraggablePanel>

      <DraggablePanel id="opacity">
        <OpacityPanel />
      </DraggablePanel>
    </div>

    {/* Bottom-center: tools + bezier values */}
    <div className="bottom-bar">
      <CurveValuesBar />
      <SaveButton />
      <TopControls />
    </div>
  </>
);

export default WideLayout;
