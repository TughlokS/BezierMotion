import React, { useRef, useState } from 'react';
import { usePlayground } from '../../context/PlaygroundContext';
import { SNAP_STEP_OPTIONS as STEPS } from '../../constants';
import { clamp } from '../../utils';
import { haptic } from '../../utils/haptics';

// ─────────────────────────────────────────────
//  SnapStepSlider – one Pointer Events path for mouse, touch and pen.
//  Press on the thumb to drag it; press anywhere on the track to jump to the
//  nearest step (and keep dragging from there). Releases snap to a step.
// ─────────────────────────────────────────────

const LAST = STEPS.length - 1;
const INSET = 34; // px between the track's end and the thumb's centre
const toStep = (position: number) => Math.round(clamp(position, 0, 1) * LAST);
const leftOf = (position: number) => `calc(${INSET}px + ${position} * (100% - ${2 * INSET}px))`;

const SnapStepSlider: React.FC = () => {
  const { snapStep, setSnapStep } = usePlayground();
  const index = Math.max(0, STEPS.indexOf(snapStep));
  /** Where the thumb is while it is dragged, 0–1 */
  const [dragged, setDragged] = useState<number | null>(null);
  const drag = useRef<{ id: number; startX: number; start: number; width: number } | null>(null);

  const position = dragged ?? index / LAST;
  const shown = toStep(position);

  const pick = (i: number) => {
    if (i !== index) setSnapStep(STEPS[i]);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = e.currentTarget;
    const rect = track.getBoundingClientRect();
    const width = rect.width - 2 * INSET;
    if (width <= 0) return;

    let start = index;
    if ((e.target as HTMLElement).closest('.slider-custom-thumb')) {
      e.preventDefault(); // grabbing the thumb: no text selection
    } else {
      start = toStep((e.clientX - rect.left - INSET) / width);
      if (start !== index) haptic(4);
      pick(start);
    }
    track.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, startX: e.clientX, start: start / LAST, width };
    setDragged(start / LAST);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const next = clamp(d.start + (e.clientX - d.startX) / d.width, 0, 1);
    if (toStep(next) !== shown) haptic(4); // a light tick at each step, like an iOS picker
    setDragged(next);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragged(null);
    // Cancelled, e.g. the page took over to scroll: keep the old step
    if (e.type !== 'pointercancel') pick(toStep(d.start + (e.clientX - d.startX) / d.width));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const next: Record<string, number> = {
      ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: LAST,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    pick(clamp(next[e.key], 0, LAST));
  };

  return (
    <div className={`slider-wrapper${dragged === null ? '' : ' is-dragging'}`}>
      <div
        className="slider-track-container"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        tabIndex={0}
        role="slider"
        aria-label="Grid Snapping Steps"
        aria-valuemin={0}
        aria-valuemax={LAST}
        aria-valuenow={index}
        aria-valuetext={`${snapStep} units`}
      >
        <div className="slider-track" />
        <div className="slider-custom-thumb" style={{ left: leftOf(position) }} />
      </div>
      <div className="slider-labels">
        {STEPS.map((step, i) => (
          <span
            key={step}
            className={`slider-label${i === shown ? ' is-active' : ''}`}
            style={{ left: leftOf(i / LAST) }}
            onClick={() => pick(i)}
          >
            {step}
          </span>
        ))}
      </div>
    </div>
  );
};

export default SnapStepSlider;
