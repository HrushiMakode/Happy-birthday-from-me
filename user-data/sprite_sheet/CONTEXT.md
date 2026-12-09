# `user-data/sprite_sheet/` — Animated Sprite Sheets

Each subfolder (`<key>/`) contains a sprite sheet image indexed into `window.SPRITE_MANIFEST` by `scripts/sync-photos.mjs` and animated by `src/effects/dancing-pandas.js`.

## Available Sprites & Specs

- `dancing_panda/` — [dancing_panda_sprite_sheet_context.md](dancing_panda/dancing_panda_sprite_sheet_context.md) (`1536 × 1024`, 6 cols × 4 rows, 24 frames).
- `purple_butterfly/` — [purple_butterfly_sprite_sheet_context.md](purple_butterfly/purple_butterfly_sprite_sheet_context.md) (`1774 × 887`, 6 cols × 4 rows, 24 frames).

## Notes

- `sync-photos.mjs` defaults each sprite entry to `cols: 6`, `rows: 4`, `totalFrames: 24`, and `DancingPandasController` slices cells proportionally using `getSpriteFrameRect()`.
- Preset selection (`both`, `dancing_panda`, `purple_butterfly`) is controlled via `pandas.spritePreset` in `config.js` or `/configs/{id}`.
