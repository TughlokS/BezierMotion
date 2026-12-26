# BezierMotion

A visual cubic-bezier curve editor for crafting custom CSS easing functions. Drag control handles, preview animations in real time, and copy the `cubic-bezier()` value straight to your clipboard.

🔗 **[Live Demo](https://tughloks.github.io/BezierMotion/)**

## Features

- **Interactive curve editor** – drag control points with real-time visual feedback
- **Animation previews** – position, scale and opacity previews that animate with your curve
- **Made for every screen** – floating panels around an open canvas on desktop, a thumb-friendly dock on phones and tablets
- **Draggable panels** – reposition the desktop panels freely, or hide them for a clear canvas
- **Preset library** – 24 built-in curves (ease, cubic, expo, circ, back, bounce and more), plus your own
- **Copy to clipboard** – one-click copy of the `cubic-bezier()` value
- **Dark / Light theme** – ripple-expand transition from the toggle button
- **Snap to grid** – optional 0.1-unit snapping for precision
- **Y-axis panning** – scroll beyond the 0–1 range for overshoot curves

## Tech Stack

- React 19 + TypeScript
- Vite
- Framer Motion
- CSS custom properties (design tokens)

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Production build
npm run build
```

## Deploy

Every push to `master` is automatically built and published to GitHub Pages
via the [`deploy.yml`](.github/workflows/deploy.yml) GitHub Actions workflow.
You can also trigger a deploy manually from the **Actions** tab
("Run workflow"). No manual build or branch management required.

## License

MIT
