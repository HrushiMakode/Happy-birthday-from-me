# `user-data/music/` — Audio Playlist

Stores audio tracks played in natural sorted order (`01_...`, `02_...`) by `src/viewer/music-player.js`.

## Supported Formats

- Extensions indexed by `scripts/sync-photos.mjs`: `.mp3`, `.wav`, `.ogg`, `.m4a`, `.aac`.
- Track titles in UI are derived via `formatTrackTitle()` in `src/shared/config-utils.js` (stripping numeric prefix like `01_` and converting underscores/hyphens to spaces).
- Playback starts automatically on surprise reveal / first interaction and advances after `music.clipDurationSec` (default `10s` in `config.js`, configurable per wish in `/configs/{id}`).
