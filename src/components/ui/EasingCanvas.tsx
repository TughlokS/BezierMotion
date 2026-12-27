import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useEasing, useView } from '../../context/PlaygroundContext';
import { formatValue } from '../../easing';
import type { Easing, Values } from '../../easing';
import { useAnimTarget } from '../../hooks/useAnimTarget';
import { useCanvasGestures } from '../../hooks/useCanvasGestures';
import { useGlide } from '../../hooks/useGlide';
import { clamp } from '../../utils';
import { SNAP_SPRING, SOFT_SPRING } from '../../utils/spring';
import { computeView } from '../../utils/viewTransform';

// ─────────────────────────────────────────────
//  EasingCanvas – the line, its handles and the dot that runs along it.
//
//  React renders the static structure. Whatever moves is one list of numbers
//  in canvas units, written straight to the SVG attributes: instantly while a
//  handle is dragged, on a spring when a preset, a typed value or another
//  easing type changes the shape. Every type draws its line with the same
//  number of segments, so any shape can turn into any other.
//
//  Panning only moves the group around it all; nothing is redrawn.
// ─────────────────────────────────────────────

const SEGMENTS = 40;
const TRACE = 2 + SEGMENTS * 6;
const HANDLES = [0, 1]; // the most any type has

const HANDLE_HIT_R = 22;        // 44px target (Apple HIG minimum)
const PILL_HEIGHT = 26;
const PILL_OFFSET_MOUSE = 44;   // value pill sits above the handle…
const PILL_OFFSET_TOUCH = 72;   // …higher for fingers so it isn't hidden under them

/** The line, then x, y of each handle and of its guide's other end. */
function geometryOf(easing: Easing, values: Values): Float64Array {
  const out = new Float64Array(TRACE + HANDLES.length * 4);
  out.set(easing.trace(values, SEGMENTS));
  const handles = easing.handles(values);
  const anchors = easing.anchors(values);
  for (const i of HANDLES) {
    // A handle this type doesn't have fades out while merging with the first
    const own = i < handles.length ? i : 0;
    out.set([handles[own].x, handles[own].y, anchors[own].x, anchors[own].y], TRACE + i * 4);
  }
  return out;
}

const EasingCanvas: React.FC = () => {
  const { easing, values, handles, activeHandle, setHoveredHandle } = useEasing();
  const { panOffsetPx, panOffsetXPx, zoom, frame } = useView();
  const { originX, originY, unitPx } = computeView({ frame, panX: panOffsetXPx, panY: panOffsetPx, zoom });

  const svgRef = useRef<SVGSVGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const marksRef = useRef<SVGPathElement>(null);
  const pillRef = useRef<SVGGElement>(null);
  const guideRefs = useRef<(SVGPathElement | null)[]>([]);
  const handleRefs = useRef<(SVGGElement | null)[]>([]);
  const dotRef = useAnimTarget<SVGGElement>('progress');

  const gestures = useCanvasGestures(svgRef);
  const topHandle = Math.min(gestures.topHandle, handles.length - 1);
  const pillHandle = activeHandle ?? topHandle;
  const pillOffset = gestures.isTouch ? PILL_OFFSET_TOUCH : PILL_OFFSET_MOUSE;

  const pillFields = easing.fields
    .map((field, i) => ({ field, text: field.unit ? formatValue(field, values[i]) : values[i].toFixed(field.decimals) }))
    .filter(({ field }) => field.handle === pillHandle);
  const pillWidth = pillFields.length * 44;

  /** Above the handle, or beside it where it would end up under the toolbar. */
  const placePill = (x: number, y: number) => {
    const hasRoomAbove = originY + y - pillOffset - PILL_HEIGHT / 2 >= frame.y;
    const beside = (pillWidth / 2 + pillOffset * 0.8) * (x > unitPx / 2 ? -1 : 1);
    pillRef.current?.setAttribute('transform', hasRoomAbove ? `translate(${x} ${y - pillOffset})` : `translate(${x + beside} ${y})`);
  };

  // ── Drawing ─────────────────────────────────────────────────────
  const { glideTo, redraw } = useGlide((g, moving) => {
    const X = (i: number) => Math.round(g[i] * unitPx * 100) / 100;
    const Y = (i: number) => Math.round(g[i] * unitPx * -100) / 100;

    let line = `M${X(0)} ${Y(1)}`;
    for (let i = 2; i < TRACE; i += 6) {
      line += `C${X(i)} ${Y(i + 1)} ${X(i + 2)} ${Y(i + 3)} ${X(i + 4)} ${Y(i + 5)}`;
    }
    lineRef.current?.setAttribute('d', line);

    for (const h of HANDLES) {
      const i = TRACE + h * 4;
      handleRefs.current[h]?.setAttribute('transform', `translate(${X(i)} ${Y(i + 1)})`);
      guideRefs.current[h]?.setAttribute('d', `M${X(i + 2)} ${Y(i + 3)}L${X(i)} ${Y(i + 1)}`);
      if (h === pillHandle) placePill(X(i), Y(i + 1));
    }

    // The small dots belong to the finished shape: hidden while it changes
    const marks = marksRef.current;
    marks?.classList.toggle('is-hidden', moving);
    if (!moving) marks?.setAttribute('d', easing.marks(values).map((m) => `M${m.x * unitPx} ${-m.y * unitPx}h.01`).join(''));
  });

  const geometry = useMemo(() => geometryOf(easing, values), [easing, values]);
  const isDragging = activeHandle !== null;
  const { isSnapping } = gestures;
  useLayoutEffect(() => {
    glideTo(geometry, !isDragging ? SOFT_SPRING : isSnapping ? SNAP_SPRING : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- how to move matters only when the shape changes
  }, [geometry, glideTo]);
  useLayoutEffect(redraw, [redraw, unitPx, pillHandle, pillOffset]);

  // ── Structure ───────────────────────────────────────────────────
  // Axis labels sit closer to the line when it's small (phones), so they
  // stay inside the stage margins instead of running off-screen.
  const labelX = -clamp(Math.round(unitPx * 0.1), 28, 48);
  const labelY = clamp(Math.round(unitPx * 0.1), 30, 48);
  const mid = unitPx / 2;

  return (
    <svg
      ref={svgRef}
      className="easing-canvas"
      aria-label={`${easing.label} editor: drag to pan, pinch or scroll to zoom, drag the handles to change the shape`}
      onPointerDown={gestures.onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      <g
        transform={`translate(${originX} ${originY})`}
        style={{ '--unit-px': `${unitPx}px` } as React.CSSProperties}
      >
        {HANDLES.map((h) => (
          <path
            key={h}
            ref={(el) => { guideRefs.current[h] = el; }}
            className={`easing-guide${h < handles.length ? '' : ' is-gone'}`}
          />
        ))}

        <path ref={lineRef} className="easing-line" />
        <path ref={marksRef} className="easing-marks" />

        {/* Runs along the line (positioned by the animation engine) */}
        <g className="easing-dot" ref={dotRef}>
          <circle className="easing-dot__shadow" cy={2} r={8.2} />
          <circle r={7.2} />
        </g>

        <circle className="easing-endpoint" r={8} />
        <circle className="easing-endpoint" r={8} cx={unitPx} cy={-unitPx} />

        {/* The handle dragged last is drawn on top */}
        {(topHandle === 1 ? HANDLES : [1, 0]).map((h) => {
          const exists = h < handles.length;
          return (
            <g
              key={h}
              ref={(el) => { handleRefs.current[h] = el; }}
              className={`easing-handle${activeHandle === h ? ' is-active' : ''}${exists ? '' : ' is-gone'}`}
              data-handle={h}
              tabIndex={exists ? 0 : -1}
              role="button"
              aria-hidden={!exists}
              aria-label={`${easing.handleLabel(h)}. Drag, or use the arrow keys (Shift for bigger steps)`}
              onKeyDown={(e) => gestures.onHandleKeyDown(h, e)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHoveredHandle(h); }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHoveredHandle(null); }}
              onFocus={() => setHoveredHandle(h)}
              onBlur={() => setHoveredHandle(null)}
            >
              <circle className="easing-handle__hit" r={HANDLE_HIT_R} />
              <circle className="easing-handle__ring" r={12} />
              <circle className="easing-handle__center" r={3.5} />
            </g>
          );
        })}

        {/* The handle's values, while it is dragged */}
        <g ref={pillRef} className={`easing-pill${isDragging ? ' is-visible' : ''}`} aria-hidden="true">
          <rect className="easing-pill__bg" x={-pillWidth / 2} y={-PILL_HEIGHT / 2} width={pillWidth} height={PILL_HEIGHT} rx={PILL_HEIGHT / 2} />
          {pillFields.map(({ field, text }, i) => (
            <text key={field.label} x={(i + 0.5) * 44 - pillWidth / 2} y={0}>{text}</text>
          ))}
          {pillFields.length === 2 && <line className="easing-pill__separator" y1={-5} y2={5} />}
        </g>

        <text className="easing-axis" x={mid} y={labelY}>TIME (T)</text>
        <text className="easing-axis" transform={`translate(${labelX} ${-mid}) rotate(-90)`}>PROGRESS (Y)</text>
      </g>
    </svg>
  );
};

export default EasingCanvas;
