# `user-data/` — Static Media Assets

Contains local photos, background music tracks, and animation sprite sheets served statically by Firebase Hosting and indexed into root `photos-manifest.js` by `scripts/sync-photos.mjs`.

## Subfolders

- `photos/` ([photos/CONTEXT.md](photos/CONTEXT.md)) — Optional per-folder starter photos (`user-data/photos/<folder>/`).
- `music/` ([music/CONTEXT.md](music/CONTEXT.md)) — Ordered birthday audio clips (`01_*`, `02_*`, ...).
- `sprite_sheet/` ([sprite_sheet/CONTEXT.md](sprite_sheet/CONTEXT.md)) — Sprite sheets and per-sprite frame specs (`*_context.md`).

After adding, renaming, or deleting any media file inside `user-data/`, run `node scripts/sync-photos.mjs` (or restart `node scripts/dev-server.mjs`) so `photos-manifest.js` reflects the changes.
