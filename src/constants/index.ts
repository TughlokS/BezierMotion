// ─────────────────────────────────────────────
//  App-wide Constants
// ─────────────────────────────────────────────

export const APP_NAME = 'CurvedMotion';
export const APP_VERSION = '0.1.0';

// Grid / Bezier coordinate system
// Each dot spacing = 0.1 bezier units  →  DOT_SPACING * 10 = 1 full unit
export const DOT_SPACING    = 40;          // px between dots (at zoom = 1, full size)
export const BEZIER_UNIT_PX = DOT_SPACING * 10; // largest px per 1.0 bezier unit = 400 (at zoom = 1)

// The curve shrinks to fit small screens, but never below this size.
export const MIN_BEZIER_UNIT_PX = 120;

// Breathing room kept around the unit box inside the stage (axis labels
// sit in these margins: "PROGRESS (Y)" on the left, "TIME (T)" below).
export const VIEW_MARGIN_X      = 44;
export const VIEW_MARGIN_TOP    = 28;
export const VIEW_MARGIN_BOTTOM = 48;

// Zoom scales the coordinate space (pixels-per-unit), not the DOM.
// zoom = 1 is always the "fit to stage" view.
export const ZOOM_MIN = 0.5;         // furthest zoom-out
export const ZOOM_FIT_MIN = 0.3;     // …except to keep far-out handles in reach on small screens
export const ZOOM_MAX = 5.0;         // closest zoom-in
export const ZOOM_SENSITIVITY = 0.0015; // wheel deltaY → exponent for the multiplicative step

// Layout: below this size the app switches from floating desktop panels
// to the touch-first stage + bottom dock layout.
export const COMPACT_LAYOUT_QUERY = '(max-width: 1023px), (max-height: 559px)';

// Inside the compact layout: when the screen is clearly wider than tall
// (phones in landscape, short windows) the dock becomes a column beside the
// canvas instead of a sheet below it. Keep in sync with _compact.css.
export const COMPACT_SIDE_DOCK_QUERY = '(min-aspect-ratio: 5/4)';

// Allowed values for the numeric settings (also used to validate what is read
// back from localStorage).
export const PRECISION_OPTIONS = [2, 3, 4];
export const LOOP_PAUSE_OPTIONS = [0, 0.25, 0.5, 1];
export const SNAP_STEP_OPTIONS = [0.5, 0.25, 0.1, 0.05, 0.025];
