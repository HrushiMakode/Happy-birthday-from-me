# `src/effects/` — Visual Celebration Overlays

Self-contained Canvas and DOM animation controllers instantiated by `src/viewer/app.js`. Each controller respects `prefers-reduced-motion` and its respective flags in `config.js` / Firestore config.

## Files

- `beat-detector.js` — Exports `BeatDetector`, `analyzeSpectrumFrame`, `createBeatState`, and `SENSITIVITY_PRESETS`:
  - Reads live Web Audio `AnalyserNode` bass/low-mid frequency bins, computes weighted energy & positive spectral flux against adaptive baselines, and emits `'beat'` (`450ms` cooldown) and `'drop'` (`2500ms` cooldown) events for `CelebrationController` and `MemoryBookController`.
- `celebration.js` — Exports `CelebrationController`:
  - Renders top row of interactive floating `#balloon-bar` SVGs (pop individually or pop all together).
  - Animates left/right corner party poppers (`#popper-left`, `#popper-right`) in lockstep with balloon confetti/glitter inside `celebrateChapterChange()` (or on manual click), plus `triggerBeatReaction(kind)` for beat-synced balloon/popper bursts.
  - Runs burst confetti and glitter particle physics on `#confetti-canvas`.
- `dancing-pandas.js` — Exports `DancingPandasController`, `computeResponsiveBaseSize`, `computeViewportBounds`, and `getSpriteFrameRect`:
  - Reads sprite metadata from `window.SPRITE_MANIFEST` (defaulting `spritePreset: 'both'` to alternate `dancing_panda` and `purple_butterfly`).
  - Uses `getSpriteFrameRect` for proportional cell slicing (`cols x rows`) across variable-resolution sprite sheets and `computeResponsiveBaseSize` for viewport-responsive sizing.
  - Supports `roamArea`: `'viewport'` (full padded viewport via `computeViewportBounds`, clearing the top balloon bar) or `'portrait'` (tight perimeter box around `#ascii-canvas`), plus `switchMode({ spritePreset, anchorElement, roamArea })` to transition into `purple_butterfly` circling the Memory Book with heart trails.
- `hearts.js` — Exports `HeartsOverlayController`:
  - Draws gentle falling red heart particles over the portrait `#hearts-canvas`.
- `book-glitter.js` — Exports `BookGlitterBurst`, `computeGlitterParticleCount`, and `getGlitterPaletteForPage`:
  - Breaks turning Memory Book pages apart into configurable swirling star/glitter particles (`0–5000`, default `1800` desktop / scaled on `<720px` mobile with `1000` floor when `>= 1000`) across the page rectangle on both `Next` and `Prev`.
- `fairy-puzzle.js` — Exports `FairyPuzzleOrchestrator`, `generateAmoebaRegions`, `keyOutWhiteBackground`, and `loadKeyedFairySprite`:
  - Generates `1–12` organic interlocking amoeba-shaped puzzle regions (`generateAmoebaRegions`) and keys out the exterior white background from `user-data/sprite_sheet/fairy/fairy.png` on load.
  - Runs an overlapping fairy relay (`fairyCount` `1–12`, `fairySpeed` `0.4–3.0x`) where the next fairy flies in **fast** while the current fairy casts wand magic **slow**, then zooms away **fast** until all pieces lock.
