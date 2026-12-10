#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './sync-photos.mjs';

const JS_FILES = [
  'config.js',
  'photos-manifest.js',
  'src/shared/config-utils.js',
  'src/shared/firebase-client.js',
  'src/viewer/app.js',
  'src/viewer/ascii-renderer.js',
  'src/viewer/client-studio.js',
  'src/viewer/cloth-mesh.js',
  'src/viewer/letter-quill.js',
  'src/viewer/memory-book.js',
  'src/viewer/music-player.js',
  'src/effects/book-glitter.js',
  'src/effects/celebration.js',
  'src/effects/dancing-pandas.js',
  'src/effects/fairy-puzzle.js',
  'src/effects/hearts.js',
  'configs/configs-app.js',
  'scripts/dev-server.mjs',
  'scripts/sync-photos.mjs',
  'scripts/ci-check.mjs',
];

for (const rel of JS_FILES) {
  execFileSync(process.execPath, ['--check', path.join(ROOT_DIR, rel)], { stdio: 'inherit' });
}

for (const jsonRel of ['firebase.json', '.firebaserc', 'firestore.indexes.json']) {
  JSON.parse(fs.readFileSync(path.join(ROOT_DIR, jsonRel), 'utf8'));
}

globalThis.window = globalThis;
await import(path.join(ROOT_DIR, 'config.js'));
await import(path.join(ROOT_DIR, 'photos-manifest.js'));

const baseConfig = globalThis.window.BIRTHDAY_CONFIG;
const manifest = globalThis.window.PHOTO_MANIFEST;
const musicManifest = globalThis.window.MUSIC_MANIFEST;
const {
  parseRoute,
  isValidConfigId,
  normalizeBookPageMs,
  normalizeLetterHandSize,
  normalizeLetterStyle,
  normalizeSlideChangeMs,
  buildRootShowcaseConfig,
  buildDefaultConfigForId,
  buildMemoryBookPages,
  encodeShareConfig,
  decodeShareConfig,
  formatTrackTitle,
  getMusicCategories,
  resolveChaptersForConfig,
  resolveMusicTracks,
  resolvePuzzlePieceCount,
  serializeConfigForFirestore,
} = await import(path.join(ROOT_DIR, 'src/shared/config-utils.js'));
const { FairyPuzzleOrchestrator, generateAmoebaRegions } = await import(
  path.join(ROOT_DIR, 'src/effects/fairy-puzzle.js')
);
const { MusicPlayer } = await import(
  path.join(ROOT_DIR, 'src/viewer/music-player.js')
);

assert.equal(parseRoute('/', '', baseConfig).isRoot, true);
assert.equal(parseRoute('/1', '', baseConfig).isRoot, false);
assert.equal(parseRoute('/configs', '', baseConfig).mode, 'configs-list');
assert.equal(parseRoute('/configs/abc123', '', baseConfig).mode, 'configs-edit');
assert.equal(isValidConfigId('src'), false);
assert.equal(isValidConfigId('scripts'), false);
assert.equal(isValidConfigId('assets'), false);
assert.equal(isValidConfigId('abc123'), true);
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets/hand.svg')));

const showcase = buildRootShowcaseConfig(baseConfig, manifest);
assert.equal(showcase.person.headline, 'Surprise Your Loved Ones');
assert.equal(showcase.person.letterStyle, 'parchment');
assert.equal(showcase.person.letterAnimation, true);
assert.equal(showcase.person.letterHandSize, 104);
assert.ok(showcase.photos.length > 0);
assert.equal(showcase.slideshow.startAutoPlay, true);
assert.equal(showcase.slideshow.autoPlayMs, 5000);
assert.equal(showcase.music.enabled, true);
assert.equal(showcase.music.category, 'friend');

const customDef = buildDefaultConfigForId('xyz123', baseConfig, manifest);
assert.equal(customDef.slideshow.startAutoPlay, true);
assert.equal(customDef.slideshow.autoPlayMs, 5000);
assert.equal(customDef.music.enabled, true);
assert.equal(customDef.music.category, 'friend');

// Categorized music resolution (checks dynamically against manifest so adding media never breaks CI)
const categories = getMusicCategories(musicManifest);
assert.ok(categories.includes('crush'));
assert.ok(categories.includes('friend'));
assert.equal(resolveMusicTracks(musicManifest, 'friend').tracks.length, musicManifest.categories.friend.length);
assert.equal(resolveMusicTracks(musicManifest, 'crush').tracks.length, musicManifest.categories.crush.length);
assert.equal(resolveMusicTracks(musicManifest, 'all').tracks.length, musicManifest.all.length);
const maaResolved = resolveMusicTracks(musicManifest, 'maa');
if (musicManifest.categories.maa && musicManifest.categories.maa.length === 0) {
  assert.equal(maaResolved.usedFallback, true);
  assert.equal(maaResolved.category, 'friend');
  assert.equal(maaResolved.tracks.length, musicManifest.categories.friend.length);
}
assert.equal(formatTrackTitle('crush/03_Dilruba_Dilnasheen.mp3'), 'Dilruba Dilnasheen');

const tok = encodeShareConfig({
  ...showcase,
  person: { ...showcase.person, letterStyle: 'image', letterAnimation: false, letterHandSize: 84 },
  music: { enabled: false, category: 'crush', startTrackIndex: 1, clipDurationSec: 15 },
  slideshow: { startAutoPlay: false, autoPlayMs: 7000 },
  pandas: { enabled: true, spritePreset: 'purple_butterfly', roamArea: 'portrait' },
  memoryBook: {
    enabled: false,
    autoPlayPages: false,
    pageDurationMs: 6000,
    glitterParticles: 2600,
    musicMode: 'best_song',
    bestSongTrackIndex: 2,
    fairyEnabled: false,
    fairyCount: 7,
    puzzlePieces: 6,
    fairySpeed: 1.4,
    fairySize: 112,
    coverTitle: 'Our Little Album',
    introQuote: 'Every smile saved here.',
    closingTitle: 'To Many More',
    closingSubtitle: 'Always cheering for you.',
  },
});
const decoded = decodeShareConfig(`#c=${tok}`);
assert.equal(decoded.person.headline, showcase.person.headline);
assert.equal(decoded.person.letterStyle, 'image');
assert.equal(decoded.person.letterAnimation, false);
assert.equal(decoded.person.letterHandSize, 84);
assert.equal(decoded.music.enabled, false);
assert.equal(decoded.music.category, 'crush');
assert.equal(decoded.slideshow.startAutoPlay, false);
assert.equal(decoded.slideshow.autoPlayMs, 7000);
assert.equal(decoded.pandas.roamArea, 'portrait');
assert.equal(decoded.memoryBook.enabled, false);
assert.equal(decoded.memoryBook.autoPlayPages, false);
assert.equal(decoded.memoryBook.pageDurationMs, 6000);
assert.equal(decoded.memoryBook.glitterParticles, 2600);
assert.equal(decoded.memoryBook.musicMode, 'best_song');
assert.equal(decoded.memoryBook.bestSongTrackIndex, 2);
assert.equal(decoded.memoryBook.fairyEnabled, false);
assert.equal(decoded.memoryBook.fairyCount, 7);
assert.equal(decoded.memoryBook.puzzlePieces, 6);
assert.equal(decoded.memoryBook.fairySpeed, 1.4);
assert.equal(decoded.memoryBook.fairySize, 112);
assert.equal(decoded.memoryBook.coverTitle, 'Our Little Album');

assert.equal(showcase.memoryBook.enabled, true);
assert.equal(showcase.memoryBook.musicMode, 'playlist');
assert.equal(showcase.memoryBook.fairyEnabled, true);
assert.equal(showcase.memoryBook.fairyCount, 4);
assert.equal(showcase.memoryBook.puzzlePieces, 0);
assert.equal(resolvePuzzlePieceCount(0, 7), 7);
assert.equal(resolvePuzzlePieceCount(6, 7), 6);
assert.equal(showcase.memoryBook.pageDurationMs, 4500);
assert.equal(showcase.memoryBook.glitterParticles, 1800);
const bookPages = buildMemoryBookPages(showcase.photos, showcase);
assert.equal(bookPages.length, showcase.photos.length + 3);
assert.equal(bookPages[0].type, 'cover');
assert.equal(bookPages[1].type, 'intro');
assert.equal(bookPages[2].type, 'memory');
assert.equal(bookPages[bookPages.length - 1].type, 'closing');

const firestorePayload = serializeConfigForFirestore(showcase, 'demo1', { uid: 'u1' });
assert.equal(firestorePayload.person.letterStyle, 'parchment');
assert.equal(firestorePayload.person.letterAnimation, true);
assert.equal(firestorePayload.person.letterHandSize, 104);
assert.equal(normalizeLetterHandSize(20), 56);
assert.equal(normalizeLetterHandSize(350), 200);
assert.equal(normalizeLetterHandSize(undefined), 104);
assert.equal(normalizeLetterStyle('image'), 'image');
assert.equal(normalizeLetterStyle('minimal'), 'minimal');
assert.equal(normalizeLetterStyle('unknown'), 'parchment');
assert.equal(firestorePayload.memoryBook.enabled, true);
assert.equal(firestorePayload.memoryBook.musicMode, 'playlist');
assert.equal(firestorePayload.memoryBook.fairyEnabled, true);
assert.equal(firestorePayload.memoryBook.fairyCount, 4);
assert.equal(firestorePayload.memoryBook.puzzlePieces, 0);
assert.equal(firestorePayload.memoryBook.glitterParticles, 1800);
assert.equal(firestorePayload.memoryBook.bestSongTrackIndex, 0);
assert.ok(Object.keys(firestorePayload.memoryBook).length <= 15);

assert.equal(normalizeSlideChangeMs(50), 100);
assert.equal(normalizeSlideChangeMs(100), 100);
assert.equal(normalizeSlideChangeMs(20000), 20000);
assert.equal(normalizeSlideChangeMs(45000), 20000);
assert.equal(normalizeSlideChangeMs(undefined), 5000);
assert.equal(normalizeBookPageMs(400), 1500);
assert.equal(normalizeBookPageMs(45000), 30000);
assert.equal(normalizeBookPageMs(undefined), 4500);

// Overlapping relay timing check: next fairy arrives while previous is still casting magic
const fairyTiming = new FairyPuzzleOrchestrator().computeTiming(4, 1);
assert.ok(fairyTiming.slotSec > fairyTiming.flyInSec);
assert.ok(fairyTiming.slotSec < fairyTiming.flyInSec + fairyTiming.castSec);

// Organic amoeba region partition check across every count 1..12
for (let count = 1; count <= 12; count++) {
  const regions = generateAmoebaRegions(count, 320, 352, 7);
  assert.equal(regions.length, count);
  for (const r of regions) {
    assert.ok(r.points.length >= 4);
    assert.ok(r.cx > 0 && r.cx < 320);
    assert.ok(r.cy > 0 && r.cy < 352);
  }
}

assert.equal(typeof MusicPlayer, 'function');
assert.ok(globalThis.window.SPRITE_MANIFEST.fairy);
assert.equal(globalThis.window.SPRITE_MANIFEST.fairy.totalFrames, 24);

assert.equal(
  resolveChaptersForConfig(
    { person: { username: 'butterfly_hashira' }, photos: [{ id: 'u1', uploadId: 'u1', src: '' }] },
    manifest
  ).chapters.length,
  1
);

console.log(`CI_CHECKS_OK (${JS_FILES.length} scripts, 3 JSON files, route & config checks passed)`);
