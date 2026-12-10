# `src/viewer/` — Public Wish Viewer (`/` and `/{id}`)

Drives the public birthday surprise UI declared in root `index.html`.

## Files

- `viewer.css` — Layout and styling for the `#intro-overlay`, left message/navigation panel (`#message-block`), right `#portrait-wrap`, `#ascii-canvas`, `#cloth-canvas`, `#hearts-canvas`, `#panda-canvas`, top `#balloon-bar`, bottom-corner `#popper-bar`, `#music-bar`, and Not Found state.
- `app.js` — Main viewer entrypoint (`<script type="module" src="/src/viewer/app.js">`):
  - Resolves route via `parseRoute()`, fetches `configs/{id}` from Firestore (or shows `Wish Not Found` for invalid/unknown non-default IDs).
  - Hydrates Firestore `uploads/{uploadId}` data URLs with caching.
  - Coordinates `AsciiPortraitRenderer`, `ClothMeshController`, `MusicPlayer`, `CelebrationController`, `HeartsOverlayController`, and `DancingPandasController`.
  - Binds intro reveal, chapter dot/button/keyboard/swipe navigation, continuous 5s slideshow timer, and music clip playback (`celebrateChapterChange` fires balloons, confetti, glitter, and corner party poppers together on image changes).
- `ascii-renderer.js` — Classic script attaching `window.AsciiPortraitRenderer`: converts source photos into monochrome + gradient-tinted character grids, supports smooth morph transitions between images, and handles `photoReveal` (`delayMs` + `fadeDurationMs` crossfade to original photo). Also exposes an offscreen surface hook for `ClothMeshController`.
- `cloth-mesh.js` — Exports `ClothMeshController`: renders `AsciiPortraitRenderer`'s output onto a WebGL grid mesh with a 2D spring-damper cloth simulation reacting to pointer pinch/drag (`stiffness`, `damping`, `pinchRadius`).
- `music-player.js` — Exports `MusicPlayer`: plays tracks from `window.MUSIC_MANIFEST` (`/user-data/music/...`), enforces per-track `clipDurationSec` (default `10s`) before auto-advancing, and unlocks autoplay on user gesture (`Open Surprise` or first pointer/key event).
- `client-studio.js` — Exports `resolveRootClientConfig` and `initClientStudio`: powers the public `"Customize & Try Free"` drawer on `/` only, persisting edits/uploads to `localStorage` and generating shareable `#c=...` URL links without Firestore writes.
