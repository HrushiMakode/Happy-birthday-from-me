# `user-data/music/` — Categorized Audio Playlists

Stores recipient-themed music folders (`friend/`, `crush/`, `maa/`, `paa/`, ...) indexed into `window.MUSIC_MANIFEST` by `scripts/sync-photos.mjs` and played by `src/viewer/music-player.js`.

## Structure & Resolution

- Folder names inside `user-data/music/<category>/` become selectable categories in both `/configs/{id}` and the `/` `"Customize & Try Free"` drawer (plus `"all"` to combine every track).
- Default category is `'friend'` (selectable per wish via `music.category` in `config.js` or Firestore).
- If a selected category folder currently has `0` tracks (for example `maa/` or `paa/` before audio files are added), `resolveMusicTracks()` in `src/shared/config-utils.js` gracefully falls back to `'friend'` (or `all`) tracks so the music player still works.

## Supported Formats

- Extensions indexed by `scripts/sync-photos.mjs`: `.mp3`, `.wav`, `.ogg`, `.m4a`, `.aac` (natural sorted per category, e.g. `01_...`, `02_...`).
- Track titles in UI are derived via `formatTrackTitle()` in `src/shared/config-utils.js`.
- Playback starts automatically (enabled by default, toggleable via `music.enabled`) and advances after `music.clipDurationSec` (default `10s`).
