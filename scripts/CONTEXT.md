# `scripts/` — Local Development Tooling

Node.js ES module utilities excluded from Firebase Hosting (`"scripts/**"` in `firebase.json`).

## Files

- `sync-photos.mjs`
  - Exports `ROOT_DIR`, `buildMediaManifest()`, and `syncPhotosManifest()`.
  - Scans `user-data/photos/<username>/`, `user-data/music/`, and `user-data/sprite_sheet/<key>/` with natural sort order (`01_...`, `02_...`) and writes root `photos-manifest.js` (`window.PHOTO_MANIFEST`, `window.MUSIC_MANIFEST`, `window.SPRITE_MANIFEST`).
  - Run after adding/removing local media: `node scripts/sync-photos.mjs`.
- `dev-server.mjs`
  - Exports `createDevServer()` and runs `syncPhotosManifest()` automatically when invoked directly (`node scripts/dev-server.mjs`, default `http://localhost:8000`).
  - Serves static assets from `ROOT_DIR`, exposes `GET /api/manifest` to regenerate `photos-manifest.js` on demand, and mirrors Firebase Hosting clean URL rewrites:
    - `/configs`, `/configs/`, `/configs/{id}` -> `configs/index.html`
    - `/`, `/{id}` -> `index.html`
- `ci-check.mjs`
  - Shared syntax, JSON config, route-parsing, and showcase/photo-resolution check run locally and in GitHub Actions (`node scripts/ci-check.mjs`).
