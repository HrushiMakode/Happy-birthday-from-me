# Birthday Surprise — Agent Guide (`AGENT.md`)

A zero-build static web application for personalized birthday surprise pages rendered as animated gradient ASCII portraits (with timed original-photo reveal, WebGL cloth pinch physics, roaming sprite-sheet animations, falling hearts, balloons, party poppers, confetti, and 10-second music clips), paired with a protected Config Studio backed by Cloud Firestore.

## Stack & Firebase Environment

- **Frontend**: Vanilla HTML, CSS, and native ES modules (no bundler, no `package.json`, no build step). Firebase Web SDK `11.1.0` loaded from `https://www.gstatic.com/firebasejs/11.1.0/`.
- **Firebase Project**: `birthday-surprise-itsme` (`https://birthday-surprise-itsme.web.app`)
- **Database**: Enterprise Cloud Firestore named database `birthday-db` in `asia-south1` (configured in `firebase.json` and `src/shared/firebase-client.js`).
- **Hosting**: Firebase Hosting with `"public": "."` in `firebase.json`. All `**/*.md`, `scripts/**`, and Firebase config files are excluded from Hosting.
- **Tooling**: Node.js (`v24` used locally) for `scripts/dev-server.mjs` and `scripts/sync-photos.mjs`; Firebase CLI via `npx -y firebase-tools@latest`.

## Route Contract

| Route | Served File | Access | Behavior |
| --- | --- | --- | --- |
| `/` | `index.html` | Public | Public **"Surprise Your Loved Ones"** showcase (`config.js` `showcasePerson`) + free client-only `"Customize & Try Free"` drawer (`localStorage` + `#c=` shareable URLs; does not query Firestore). |
| `/{id}` | `index.html` | Public | Loads `configs/{id}` from Firestore; falls back to `user-data/photos/{id}` if `{id}` is a known default/folder ID; otherwise shows **Wish Not Found**. |
| `/configs` | `configs/index.html` | Google Sign-In (`AUTHORIZED_EDITOR_EMAILS`) | Lists all saved Firestore `configs` with metadata, open/copy/delete actions, and new config creation (random 6-char short ID or custom slug). |
| `/configs/{id}` | `configs/index.html` | Google Sign-In (`AUTHORIZED_EDITOR_EMAILS`) | Protected editor for `{id}` supporting photo uploads (`configs/{id}/uploads/{uploadId}`), folder selection, swap/reorder/clear, **Rename ID**, **Delete**, and **Reset Default**. |

- Invalid or multi-segment viewer routes (including removed legacy `/config` or `/{id}/config`) trigger **Wish Not Found** via `parseRoute()` + `showWishNotFound()`.

## Repository Map & Layering Rules

Read the local `CONTEXT.md` inside any subdirectory before modifying files there:

- `config.js` — Global default template (`window.BIRTHDAY_CONFIG`) for person copy, ASCII/morph settings, slideshow, `photoReveal`, `music`, `celebration`, `pandas`, `cloth`, and `memoryBook`.
- `photos-manifest.js` — Auto-generated globals (`window.PHOTO_MANIFEST`, `window.MUSIC_MANIFEST`, `window.SPRITE_MANIFEST`) written by `scripts/sync-photos.mjs`.
- `src/` ([src/CONTEXT.md](src/CONTEXT.md)) — Client source organized strictly in one-way layers:
  - `src/shared/` ([src/shared/CONTEXT.md](src/shared/CONTEXT.md)) — Domain logic, route parsing, config merging/serialization (`config-utils.js`), and Firebase Auth/Firestore client (`firebase-client.js`). **Must stay free of DOM viewer/studio coupling.**
  - `src/viewer/` ([src/viewer/CONTEXT.md](src/viewer/CONTEXT.md), [memory-book-context.md](src/viewer/memory-book-context.md)) — Public wish viewer (`app.js`, `viewer.css`, `ascii-renderer.js`, `cloth-mesh.js`, `music-player.js`, `memory-book.js`, `memory-book.css`, `client-studio.js`). May import from `../shared/*` and `../effects/*`.
  - `src/effects/` ([src/effects/CONTEXT.md](src/effects/CONTEXT.md)) — Self-contained visual overlays (`celebration.js`, `dancing-pandas.js`, `hearts.js`, `book-glitter.js`). Should stay isolated from routing/Firestore.
- `configs/` ([configs/CONTEXT.md](configs/CONTEXT.md)) — Protected `/configs` and `/configs/{id}` dashboard & editor UI (`index.html`, `configs.css`, `configs-app.js`). May import from `../src/shared/*`.
- `scripts/` ([scripts/CONTEXT.md](scripts/CONTEXT.md)) — Local Node dev server (`dev-server.mjs`) and media manifest scanner (`sync-photos.mjs`).
- `user-data/` ([user-data/CONTEXT.md](user-data/CONTEXT.md)) — Static media assets under `music/`, `photos/`, and `sprite_sheet/`.
- `assets/` — Static illustration assets (including `hand.svg` for the animated quill writing hand).

## Firestore Data Model & Security Invariants

- **Collections**:
  - `configs/{configId}` — Serialized wish config (`person`, `photos`, `ascii`, `morph`, `slideshow`, `photoReveal`, `music`, `celebration`, `pandas`, `cloth`, `memoryBook`, `updatedByUid`, `updatedAt`).
  - `configs/{configId}/uploads/{uploadId}` — Compressed base64 JPEG `dataUrl` image documents uploaded from `/configs/{id}` (`mimeType`, `dataUrl`, `size`, `updatedByUid`, `updatedAt`).
- **Authorized Editors**: `makoderakhi@gmail.com` and `makodehrushikesh@gmail.com` (`AUTHORIZED_EDITOR_EMAILS` in `src/shared/config-utils.js` AND `isAuthorizedEditor()` in `firestore.rules` — **both must stay in sync**).
- **Security Rules Workflow**: Always delegate edits to `firestore.rules` to the `firestore-rules-author` subagent rather than editing rules directly. Never import `firebase-firestore-pipelines.js` on Firebase `11.1.0` CDN (returns HTTP 404); use `firebase-firestore.js` `getDocs()`.
- **Photo Resolution Invariant**: `resolveChaptersForConfig()` only auto-populates from `user-data/photos/{username}/` when `configured.length === 0 && cfg.autoPopulateFolder !== false`, so Firestore-uploaded photos never get mixed with default folder photos unless explicitly present in `photos`.
- **Reserved IDs**: Any new top-level file/folder under root (such as `assets`) must be added to `RESERVED_IDS` in `src/shared/config-utils.js` so `/{id}` cannot collide with static assets.

## Common Commands

```bash
# 1. Regenerate photos-manifest.js after adding/removing files in user-data/
node scripts/sync-photos.mjs

# 2. Start local dev server (also refreshes photos-manifest.js on startup; http://localhost:8000)
node scripts/dev-server.mjs

# 3. Run all syntax, JSON, and route/config unit checks (also used in CI)
node scripts/ci-check.mjs

# 4. Deploy Firestore rules/indexes and Hosting (manual CLI or automated via .github/workflows/)
npx -y firebase-tools@latest deploy --only firestore,hosting --project birthday-surprise-itsme --non-interactive
```
