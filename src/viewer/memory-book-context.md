# "A Little Book of Memories" Feature Context

An interactive lavender/pastel-purple spiral-bound scrapbook finale (`src/viewer/memory-book.js` + `src/viewer/memory-book.css`) that plays automatically after the initial ASCII + photo-reveal slideshow finishes cycling through all photos once.

## End-to-End Flow

1. **Slideshow Pass (`src/viewer/app.js`)**:
   - Visitor clicks **Open Surprise**; the ASCII portrait + timed photo reveal cycles through every configured/uploaded photo once (default `5000ms` per slide, tracking `viewedSlides`).
   - Visitors can also open the book early via `#btn-open-book` (`📖 Open Book of Memories`), shown when `memoryBook.enabled !== false`.
2. **Memory Book Transition (`openMemoryBookFinale()`)**:
   - Opens `#memory-book-overlay` (`MemoryBookController.open()`), rendering:
     - **Cover** (`coverTitle`, gold spiral rings, brass corners, satin bow, lavender sprigs, butterflies)
     - **Intro Spread** (`introQuote` on torn parchment + first photo Polaroid)
     - **Memory 01..N** (each configured/uploaded photo framed in washi-taped Polaroid cards with `MEMORY_BOOK_TITLES`, `caption`, and `label` as `Date:`)
     - **Closing Back Cover** (`closingTitle`, `closingSubtitle`, **Read Again** & **Back to ASCII**)
   - **Purple Butterflies + Heart Trails**: Elevates `#panda-canvas` (`.is-above-book` `z-index: 42`) and calls `pandas.switchMode({ spritePreset: 'purple_butterfly', anchorElement: memoryBook.getBookStageElement(), roamArea: 'portrait' })`.
   - **Best Song Playback**: Calls `player.playTrackAt(bestIdx, { fullSong: true, loop: true })` to play `memoryBook.bestSongTrackIndex` (from `music.category`) in full without the `10s` clip cutoff.
3. **3D Page Turn & Configurable 1,000+ Glitter Break-Apart (`src/effects/book-glitter.js`)**:
   - Two-layer `grid-area: 1 / 1` 3D page-turn (`0.8s` perspective flip) on **Next** and **Prev** (supports auto-flip every `pageDurationMs`, Prev/Next buttons, dots, touch swipe, `ArrowLeft`/`ArrowRight`, and `Escape`).
   - `BookGlitterBurst.burstFromRect()` releases a curl-wave of twinkling star/glitter particles across the turning page (`memoryBook.glitterParticles`, default `1800`, configurable `0–5000`, scaled cleanly on `<720px` mobile to `max(1000, round(n * 0.78))` when `>= 1000`).
4. **Return to ASCII (`onClose`)**:
   - Restores `cfg.pandas.spritePreset`, `cfg.pandas.roamArea`, and `#ascii-canvas` anchor; restores `player.restoreClipPlayback()`; and resumes the ASCII slideshow if `slideshow.startAutoPlay !== false`.

## Configuration Surface (`config.memoryBook`)

| Key | Default | Bounds / Notes |
| --- | --- | --- |
| `enabled` | `true` | Enables automatic Memory Book finale + `#btn-open-book`. |
| `autoPlayPages` | `true` | Auto-turns scrapbook pages on open. |
| `pageDurationMs` | `4500` | `1500–30000` ms per scrapbook page. |
| `glitterParticles` | `1800` | `0–5000` glitter particles per flip (`0` disables). |
| `bestSongTrackIndex` | `0` | Track index within active `music.category` played in full during finale. |
| `coverTitle` | `'A Little Book of Memories'` | Max `120` chars in Firestore. |
| `introQuote` | `'A collection of beautiful moments...'` | Max `400` chars in Firestore. |
| `closingTitle` | `'More Beautiful Moments Ahead'` | Max `120` chars in Firestore. |
| `closingSubtitle` | `'Wishing you countless reasons to smile.'` | Max `200` chars in Firestore. |

- Editable in **`/configs/{id}`** (Section 5, persisted to Firestore `configs/{configId}.memoryBook`, bounded to `<= 15` keys in `firestore.rules`) and **`/` `"Customize & Try Free"` drawer** (`localStorage` + `#c=` share URLs).
