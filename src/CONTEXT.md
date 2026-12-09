# `src/` — Client Application Modules

All browser-side JavaScript and viewer styling live here in native ES modules (plus `ascii-renderer.js`, which attaches `window.AsciiPortraitRenderer` before `app.js` loads).

## Directory Layout & Dependency Rules

| Subfolder | Purpose | Allowed Imports |
| --- | --- | --- |
| `shared/` | Config routing/merging/validation and Firebase Auth/Firestore client | External CDN Firebase SDK (`11.1.0`) and sibling files in `shared/` only |
| `viewer/` | Public wish stage (`/` and `/{id}`), ASCII canvas, cloth WebGL shader, music player | `../shared/*`, `../effects/*`, and sibling files in `viewer/` |
| `effects/` | Celebration overlays (balloons, poppers, confetti, roaming sprites, hearts) | Browser Canvas/DOM APIs only (no `viewer/` or `firebase-client.js` imports) |

Notice `configs/` (at root so `/configs` Hosting rewrites resolve cleanly) also imports strictly from `../src/shared/*`.

## Conventions

- No bundler or transpiler: every relative import path in ESM files must include the explicit `.js` extension.
- Root-relative asset URLs (`/src/viewer/viewer.css`, `/user-data/...`, `/photos-manifest.js`, `/config.js`) are expected because clean routes like `/{id}` and `/configs/{id}` change `window.location.pathname` depth.
