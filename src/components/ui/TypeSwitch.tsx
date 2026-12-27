import React from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { EASING_LIST } from '../../easing';
import type { EasingType } from '../../easing';
import { haptic } from '../../utils/haptics';
import SegmentedControl from './SegmentedControl';

const TYPES = EASING_LIST.map(({ type, label }) => ({ value: type, label }));

/** What kind of motion the canvas edits. Handles, values, presets and copy formats follow it. */
const TypeSwitch: React.FC = () => {
  const { type, setType } = usePlayground();
  const onChange = (next: EasingType) => {
    setType(next);
    haptic(6);
  };
  return <SegmentedControl label="Type of motion" className="type-switch" options={TYPES} value={type} onChange={onChange} />;
};

export default TypeSwitch;
