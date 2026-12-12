# `configs/` — Protected Config Studio (`/configs` & `/configs/{id}`)

Protected configuration dashboard and editor UI served via Firebase Hosting rewrites (`/configs`, `/configs/**` -> `/configs/index.html`) and mirrored by `scripts/dev-server.mjs`.

## Files

- `index.html` — Single HTML shell shared by both list view (`#configs-list-view`) and edit view (`#configs-edit-view`), gated behind `#auth-gate` until Google Sign-In succeeds with an email in `AUTHORIZED_EDITOR_EMAILS`.
- `configs.css` — Dark minimal studio styling for cards, config grid, photo rows, gradient color pickers, and responsive forms.
- `configs-app.js` — Controller for both studio modes:
  - **List Mode (`/configs`)**: Calls `listAllConfigDocs()`, renders saved config cards with metadata, provides **Open Wish**, **Edit**, **Copy Link**, **Delete**, default template shortcuts, and `+ Create & Edit` with auto-generated `generateShortId()` or custom slug.
  - **Edit Mode (`/configs/{id}`)**: Loads `fetchConfigDoc(id)` or falls back to `buildDefaultConfigForId(id, baseConfig, manifest)`. Supports:
    - **Rename ID** (`renameConfigDoc`, migrating `uploads/*` subcollection docs and removing the old config doc).
    - **Photo Management**: `Custom uploads only (no folder)` vs `user-data/photos/*` selector, client-side JPEG compression before upload to `configs/{id}/uploads/{uploadId}`, `Swap`, `Up/Down` reorder, `Remove`, `Clear All`, and 3-stop gradient color pickers.
    - **Music & Memory Book Settings**: `Music Category` (`friend`, `crush`, `maa`, `paa`, `all`) dynamically drives both `Starting Song` and Section 5 `Best / Finale Song`, alongside `memoryBook` toggles (`enabled`, `autoPlayPages`), `pageDurationMs`, `glitterParticles` (`0–5000`), and Cover/Intro/Closing text.
    - **Form | JSON Mode Toggle**: Bidirectional sync between the visual form (`#configs-form-panel`) and full editable JSON (`#configs-json-panel`), with live `firestore.rules` schema validation, `Tab` indentation, **Copy JSON**, **Format**, **Import `.json`**, and **Download `.json`**.
    - **Reset Default** & **Save to Firestore**.

## Notes

- Keep `/configs` at repo root unless `firebase.json` `hosting.rewrites` and `scripts/dev-server.mjs` are updated together.
- Do not call Firestore `listAllConfigDocs()` until `#auth-gate` verifies an authorized user; Firestore rules reject unauthenticated `list` queries with `403`.
