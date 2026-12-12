# `src/viewer/` — Public Wish Viewer (`/` and `/{id}`)

Drives the public birthday surprise UI declared in root `index.html`.

## Files

- `viewer.css` — Layout and styling for the `#intro-overlay`, left message/navigation panel (`#message-block`, with `#letter-scroll` supporting `data-style="parchment" | "image" | "minimal"`, asymmetric cracked SVG parchment, and two-roller unroll animation), right `#portrait-wrap`, `#ascii-canvas`, `#cloth-canvas`, `#hearts-canvas`, `#panda-canvas`, top `#balloon-bar`, bottom-corner `#popper-bar`, `#music-bar`, and Not Found state.
- `letter-quill.js` — Exports `LetterQuillController` and `populateInkSpans`: splits Wishes / Personal Message / Sign-off into non-reflowing character spans, unrolls `#letter-scroll` from center with a crimson wax seal, and animates `/assets/hand.svg` along exact DOM letter coordinates.
- `app.js` — Main viewer entrypoint (`<script type="module" src="/src/viewer/app.js">`):
  - Resolves route via `parseRoute()`, fetches `configs/{id}` from Firestore (or shows `Wish Not Found` for invalid/unknown non-default IDs).
  - Hydrates Firestore `uploads/{uploadId}` data URLs with caching.
  - Coordinates `AsciiPortraitRenderer`, `ClothMeshController`, `MusicPlayer`, `BeatDetector`, `CelebrationController`, `HeartsOverlayController`, and `DancingPandasController` (routing strong beats to balloon/popper pops and huge drops inside Memory Book to `triggerDropGlitter()`).
  - Binds intro reveal, chapter dot/button/keyboard/swipe navigation, continuous 5s slideshow timer, music clip playback (`celebrateChapterChange` fires balloons, confetti, glitter, and corner party poppers together on image changes), and automatic transition to `MemoryBookController` after all slides complete one pass.
- `ascii-renderer.js` — Classic script attaching `window.AsciiPortraitRenderer`: converts source photos into monochrome + gradient-tinted character grids, supports smooth morph transitions between images, and handles `photoReveal` (`delayMs` + `fadeDurationMs` crossfade to original photo). Also exposes an offscreen surface hook for `ClothMeshController`.
- `cloth-mesh.js` — Exports `ClothMeshController`: renders `AsciiPortraitRenderer`'s output onto a WebGL grid mesh with a 2D spring-damper cloth simulation reacting to pointer pinch/drag (`stiffness`, `damping`, `pinchRadius`).
- `music-player.js` — Exports `MusicPlayer`: plays tracks from `window.MUSIC_MANIFEST` (`/user-data/music/...`), lazily wires a Web Audio `MediaElementAudioSourceNode` + `AnalyserNode` (`getAnalyserNode()`) for live beat detection, enforces per-track `clipDurationSec` (default `10s`) before auto-advancing, and exposes `playTrackAt(index, { fullSong, loop })`, `setClipMode()`, and `restoreClipPlayback()` for the Memory Book finale.
- `memory-book.js`, `memory-book.css` & [memory-book-context.md](memory-book-context.md) — Exports `MemoryBookController`: lavender spiral-bound scrapbook ("A Little Book of Memories") displaying Cover -> Intro -> Memory 01..N -> Closing pages with 3D two-layer page flips and configurable `BookGlitterBurst` particles after the ASCII slideshow finishes one pass.
- `client-studio.js` — Exports `resolveRootClientConfig` and `initClientStudio`: powers the public `"Customize & Try Free"` drawer on `/` only, persisting edits/uploads (including `memoryBook` Best Song & Flip Glitter count) to `localStorage` and generating shareable `#c=...` URL links without Firestore writes.
