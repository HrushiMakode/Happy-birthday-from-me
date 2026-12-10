# `src/effects/` — Visual Celebration Overlays

Self-contained Canvas and DOM animation controllers instantiated by `src/viewer/app.js`. Each controller respects `prefers-reduced-motion` and its respective flags in `config.js` / Firestore config.

## Files

- `celebration.js` — Exports `CelebrationController`:
  - Renders top row of interactive floating `#balloon-bar` SVGs (pop individually or pop all together).
  - Animates left/right corner party poppers (`#popper-left`, `#popper-right`) in lockstep with balloon confetti/glitter inside `celebrateChapterChange()` (or on manual click).
  - Runs burst confetti and glitter particle physics on `#confetti-canvas`.
- `dancing-pandas.js` — Exports `DancingPandasController`, `computeResponsiveBaseSize`, `computeViewportBounds`, and `getSpriteFrameRect`:
  - Reads sprite metadata from `window.SPRITE_MANIFEST` (defaulting `spritePreset: 'both'` to alternate `dancing_panda` and `purple_butterfly`).
  - Uses `getSpriteFrameRect` for proportional cell slicing (`cols x rows`) across variable-resolution sprite sheets and `computeResponsiveBaseSize` for viewport-responsive sizing.
  - Supports `roamArea`: `'viewport'` (full padded viewport via `computeViewportBounds`, clearing the top balloon bar) or `'portrait'` (tight perimeter box around `#ascii-canvas`), both gently deflecting around the portrait center and emitting fading red heart trails.
- `hearts.js` — Exports `HeartsOverlayController`:
  - Draws gentle falling red heart particles over the portrait `#hearts-canvas`.
