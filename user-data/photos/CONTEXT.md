# `user-data/photos/` — Built-in Photo Folders

Each direct subfolder under `user-data/photos/<folder>/` is indexed into `window.PHOTO_MANIFEST` by `scripts/sync-photos.mjs`.

## Usage Rules

- Supported extensions: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif` (natural-sorted).
- Built-in folder IDs (such as `butterfly_hashira`) can be opened directly at `/{folder}` or selected via **Default Photo Folder** in `/configs/{id}`.
- Custom wishes uploaded in `/configs/{id}` store compressed JPEG images inside Cloud Firestore (`configs/{id}/uploads/{uploadId}`) and use `person.username: ""` (`Custom uploads only`) so folder files here are not mixed into custom wishes.
