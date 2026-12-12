# `src/shared/` — Shared Config & Firebase Layer

Consumed by both `src/viewer/app.js` and `configs/configs-app.js`. Keep this folder UI-agnostic and DOM-free (aside from pure data helpers and Firebase SDK calls) so unit tests can import `config-utils.js` directly in Node.

## Files

- `config-utils.js`
  - **Auth allowlist**: `AUTHORIZED_EDITOR_EMAILS`, `isAuthorizedEditorEmail(email)`.
  - **Route & ID validation**: `parseRoute(pathname, search, baseConfig)`, `isValidConfigId(id)`, `generateShortId(length = 6)`, `getDefaultConfigId(baseConfig)`, `isKnownDefaultId(id, baseConfig, manifest)`.
    - Keep `RESERVED_IDS` updated whenever adding top-level files or folders in the repo root.
  - **Config resolution, JSON & serialization**: `resolveChaptersForConfig(cfg, manifest)`, `buildDefaultConfigForId(id, baseConfig, manifest)`, `mergeConfigWithDefaults(remoteDoc, id, baseConfig, manifest)`, `serializeConfigForFirestore(configObj, id, user)`, `extractEditableConfig(configObj)`, `validateEditableConfigJson(rawText, id, baseConfig, manifest)`.
  - **Root showcase, sharing & music/book helpers**: `buildRootShowcaseConfig`, `encodeShareConfig`, `decodeShareConfig`, `mergeClientDraftConfig` (`#c=` URLs), `getMusicCategories`, `resolveMusicTracks`, `DEFAULT_MEMORY_BOOK`, `MEMORY_BOOK_TITLES`, `buildMemoryBookPages`.
  - **Formatting & color helpers**: `DEFAULT_PALETTES`, `normalizeBeatSensitivity`, `rgbToHex`, `hexToRgb`, `normalizeStopsToRgb`, `normalizeStopsToHex`, `formatTrackTitle`, `normalizePhotoSrc`.
- `firebase-client.js`
  - Initializes Firebase Web SDK `11.1.0` (`FIREBASE_WEB_CONFIG`) connected to the standard `(default)` Firestore database (`FIRESTORE_DATABASE_ID = '(default)'`).
  - Auth helpers: `observeAuth`, `signInWithGoogle`, `signOutUser`, `getCurrentUser`.
  - Firestore helpers (`configs` collection + `uploads` subcollection): `fetchConfigDoc`, `listAllConfigDocs`, `saveConfigDoc`, `saveUploadedPhoto`, `fetchUploadedPhoto`, `deleteConfigWithUploads`, `renameConfigDoc`.

## Key Invariants

- `resolveChaptersForConfig` must only auto-populate folder files from `PHOTO_MANIFEST` when `configured.length === 0 && cfg.autoPopulateFolder !== false`. Otherwise, Firestore `uploadId` configs would pull in `user-data/photos/` files.
- `buildDefaultConfigForId` gives custom/random non-folder IDs `username: ''` and `photos: []`, while default `'1'` and matching folder names populate from `PHOTO_MANIFEST`.
- `AUTHORIZED_EDITOR_EMAILS` must mirror `isAuthorizedEditor()` in root `firestore.rules`.
