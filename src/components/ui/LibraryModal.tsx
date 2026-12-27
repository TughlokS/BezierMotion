import React from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { EASING_LIST } from '../../easing';
import type { EasingType } from '../../easing';
import type { Preset } from '../../easing/presets';
import PresetTile from './PresetTile';
import TabbedWindow from './TabbedWindow';
import type { WindowTab } from './TabbedWindow';
import { BounceIcon, CurveIcon, SpringIcon, UserIcon } from './icons';

// ─────────────────────────────────────────────
//  LibraryModal – every preset of every type. Picking one loads it, switches
//  the canvas to its type and closes the library; a notice offers the way back.
// ─────────────────────────────────────────────

const PresetGrid: React.FC<{ show: (preset: Preset) => boolean }> = ({ show }) => {
  const { presets, activePreset, pickFromLibrary, deletePreset } = usePlayground();
  return (
    <div className="library-grid" role="list">
      {presets.filter(show).map((preset) => (
        <PresetTile
          key={preset.id}
          preset={preset}
          active={preset === activePreset}
          onSelect={pickFromLibrary}
          onDelete={deletePreset}
        />
      ))}
    </div>
  );
};

const TypePage: React.FC<{ type: EasingType; summary: string }> = ({ type, summary }) => (
  <>
    <p className="library-summary">{summary}</p>
    <PresetGrid show={(p) => p.isLocked && p.type === type} />
  </>
);

const OwnPage: React.FC = () => {
  const { ownPresetCount } = usePlayground();
  if (ownPresetCount) return <PresetGrid show={(p) => !p.isLocked} />;
  return (
    <p className="library-summary">
      Nothing here yet. Change any preset, then press Save next to its name to keep your version.
    </p>
  );
};

const ICONS: Record<EasingType, React.ReactNode> = {
  curve: <CurveIcon size={16} />,
  spring: <SpringIcon size={16} />,
  bounce: <BounceIcon size={16} />,
};

const TABS: WindowTab<EasingType | 'own'>[] = [
  ...EASING_LIST.map(({ type, label, summary }) => ({
    id: type, label, icon: ICONS[type], component: () => <TypePage type={type} summary={summary} />,
  })),
  { id: 'own', label: 'Yours', icon: <UserIcon size={16} />, component: OwnPage },
];

/** Opens at the type that is on the canvas. */
const LibraryModal: React.FC = () => {
  const { type, openWindow, setOpenWindow } = usePlayground();
  if (openWindow !== 'library') return null;
  return (
    <TabbedWindow
      title="Library"
      className="library"
      tabs={TABS}
      initialTab={type}
      onClose={() => setOpenWindow(null)}
    />
  );
};

export default LibraryModal;
