# "A Little Book of Memories" Feature Context

An interactive lavender/pastel-purple spiral-bound scrapbook finale (`src/viewer/memory-book.js` + `src/viewer/memory-book.css`) that plays automatically after the initial ASCII + photo-reveal slideshow finishes cycling through all photos once.

## End-to-End Flow

1. **Slideshow Pass (`src/viewer/app.js`)**:
   - Visitor clicks **Open Surprise**; the ASCII portrait + timed photo reveal cycles through every configured/uploaded photo once (default `5000ms` per slide, tracking `viewedSlides`).
   - Visitors can also open the book early via `#btn-open-book` (`📖 Open Book of Memories`), shown when `memoryBook.enabled !== false`.
2. **Memory Book Transition (`openMemoryBookFinale()`)**:
   - Opens `#memory-book-overlay` (`MemoryBookController.open()`), rendering Cover -> Intro Spread -> Memory `01..N` -> Closing Back Cover.
   - **Purple Butterflies + Heart Trails**: Elevates `#panda-canvas` (`.is-above-book` `z-index: 42`) and calls `pandas.switchMode({ spritePreset: 'purple_butterfly', anchorElement: memoryBook.getBookStageElement(), roamArea: 'portrait' })`.
   - **Whole Playlist vs. Best Song (`memoryBook.musicMode`)**:
     - `'playlist'` (default): Plays full songs (`clipDurationSec = 0`) sequentially looping through the active `music.category` playlist starting at `bestSongTrackIndex`, with live track pill + `♪ Play/Pause` + `⏭` skip controls in the Memory Book top bar.
     - `'best_song'`: Loops a single track (`bestSongTrackIndex`) in full.
3. **Multi-Fairy Amoeba Puzzle Reveal (`src/effects/fairy-puzzle.js`)**:
   - On `intro` and `memory` Polaroid pages (when `fairyEnabled !== false`), `generateAmoebaRegions(resolvePuzzlePieceCount(puzzlePieces, fairyCount))` partitions the photo into `1–12` interlocking organic amoeba-shaped puzzle regions (`puzzlePieces: 0` auto-matches `fairyCount` so increasing fairies increases pieces too).
   - Using `user-data/sprite_sheet/fairy/fairy.png` (`2496 × 1664`, `6 × 4`, `24` frames, exterior white background keyed out once on load while keeping inner whites intact), fairies run an **overlapping relay** (`slotSec = max(0.24 / speed, castSec * 0.62)`): while one fairy is in her slow wand-casting phase (`7.5 * speed FPS`), the next fairy starts swooping in **fast** (`18 * speed FPS`), keeping at least one fairy actively working until all amoeba pieces lock and the final fairy exits **fast** (`19 * speed FPS`).
   - Auto-flip waits cleanly until all amoeba pieces finish assembling before counting down the page turn.
4. **3D Page Turn & Configurable Glitter Break-Apart (`src/effects/book-glitter.js`)**:
   - Two-layer `grid-area: 1 / 1` 3D page-turn (`0.8s` perspective flip) on **Next** and **Prev** triggers `BookGlitterBurst.burstFromRect()` (`memoryBook.glitterParticles`, default `1800`, `0–5000`).
5. **Return to ASCII (`onClose`)**:
   - Stops active fairy loops, clears glitter, restores `cfg.pandas` + `player.restoreClipPlayback()`, and resumes the ASCII slideshow if `slideshow.startAutoPlay !== false`.

## Configuration Surface (`config.memoryBook`)

| Key | Default | Bounds / Notes |
| --- | --- | --- |
| `enabled` | `true` | Enables automatic Memory Book finale + `#btn-open-book`. |
| `autoPlayPages` | `true` | Auto-turns scrapbook pages on open. |
| `pageDurationMs` | `4500` | `1500–30000` ms per scrapbook page (waits for puzzle completion if enabled). |
| `glitterParticles` | `1800` | `0–5000` glitter particles per flip (`0` disables). |
| `musicMode` | `'playlist'` | `'playlist'` (full category playlist) or `'best_song'` (single looped track). |
| `bestSongTrackIndex` | `0` | Starting (or looped favorite) track index within active `music.category`. |
| `fairyEnabled` | `true` | Enables overlapping fairy amoeba puzzle assembly on Polaroid pages. |
| `fairyCount` | `4` | `1–12` fairies taking turns across puzzle pieces. |
| `puzzlePieces` | `0` | `0` = Auto (matches `fairyCount`, 1 piece per fairy), or fixed `2, 3, 4, 6, 8, 9, 12`. |
| `fairySpeed` | `1` | `0.4–3.0` animation speed multiplier for fairy flight & wand casting. |
| `fairySize` | `92` | `48–160` px base fairy sprite size (scales responsively). |
| `coverTitle` | `'A Little Book of Memories'` | Max `120` chars in Firestore. |
| `introQuote` | `'A collection of beautiful moments...'` | Max `400` chars in Firestore. |
| `closingTitle` | `'More Beautiful Moments Ahead'` | Max `120` chars in Firestore. |
| `closingSubtitle` | `'Wishing you countless reasons to smile.'` | Max `200` chars in Firestore. |

- Editable in **`/configs/{id}`** (Section 5, persisted to Firestore `configs/{configId}.memoryBook`, `15 <= 15` keys bound in `firestore.rules`) and **`/` `"Customize & Try Free"` drawer** (`localStorage` + `#c=` share URLs).
