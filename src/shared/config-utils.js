export const AUTHORIZED_EDITOR_EMAILS = [
  'narutoitachi329@gmail.com',
  'makodehrushikesh@gmail.com',
];

export function isAuthorizedEditorEmail(email) {
  if (!email) return false;
  return AUTHORIZED_EDITOR_EMAILS.includes(String(email).trim().toLowerCase());
}

export const MEMORY_BOOK_TITLES = [
  'A Moment to Remember',
  'A Day Full of Smiles',
  'Laughs We Will Keep',
  'A Special Memory',
  'Good Times, Great Vibes',
  'A Memory to Treasure',
  'The Little Moments',
  'Happy Memories',
  'Remember This?',
  'So Many Smiles',
];

export const DEFAULT_MEMORY_BOOK = {
  enabled: true,
  coverTitle: 'A Little Book of Memories',
  introQuote:
    'A collection of beautiful moments, little smiles, and memories worth cherishing forever.',
  closingTitle: 'More Beautiful Moments Ahead',
  closingSubtitle: 'Wishing you countless reasons to smile.',
  pageDurationMs: 4500,
  autoPlayPages: true,
  glitterParticles: 1800,
  musicMode: 'playlist',
  bestSongTrackIndex: 0,
  fairyEnabled: true,
  fairyCount: 4,
  puzzlePieces: 0,
  fairySpeed: 1,
  fairySize: 92,
};

export function normalizePuzzlePieces(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0; // 0 = auto-match fairyCount
  return Math.min(12, Math.max(1, Math.round(num)));
}

export function normalizeSlideChangeMs(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5000;
  return Math.min(20000, Math.max(100, Math.round(num)));
}

export function normalizeBookPageMs(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 4500;
  return Math.min(30000, Math.max(1500, Math.round(num)));
}

export function normalizeLetterStyle(val) {
  const clean = String(val || 'parchment').trim().toLowerCase();
  if (clean === 'image' || clean === 'minimal') return clean;
  return 'parchment';
}

export function normalizeLetterHandSize(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 104;
  return Math.min(200, Math.max(56, Math.round(num)));
}

export function normalizeFairyCount(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 4;
  return Math.min(12, Math.max(1, Math.round(num)));
}

export function resolvePuzzlePieceCount(puzzlePieces, fairyCount) {
  const pieces = normalizePuzzlePieces(puzzlePieces);
  if (pieces > 0) return pieces;
  return normalizeFairyCount(fairyCount);
}

export function normalizeFairySpeed(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 1;
  return Math.min(3, Math.max(0.4, Math.round(num * 100) / 100));
}

export function buildMemoryBookPages(chapters, cfg) {
  const photos = Array.isArray(chapters) ? chapters : [];
  const mb = (cfg && cfg.memoryBook) || {};
  const pages = [
    {
      type: 'cover',
      title: String(mb.coverTitle || DEFAULT_MEMORY_BOOK.coverTitle),
    },
    {
      type: 'intro',
      quote: String(mb.introQuote || DEFAULT_MEMORY_BOOK.introQuote),
      featurePhoto: photos[0] || null,
    },
  ];

  photos.forEach((ch, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const fallbackTitle = MEMORY_BOOK_TITLES[idx % MEMORY_BOOK_TITLES.length];
    pages.push({
      type: 'memory',
      index: idx,
      memoryTag: `Memory ${num}`,
      title: ch.title || fallbackTitle,
      caption: ch.caption || 'Some moments hold a special place in our hearts forever.',
      dateLabel: ch.label || '',
      src: ch.src || '',
      uploadId: ch.uploadId || '',
      gradientStops: ch.gradientStops || DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length],
    });
  });

  pages.push({
    type: 'closing',
    title: String(mb.closingTitle || DEFAULT_MEMORY_BOOK.closingTitle),
    subtitle: String(mb.closingSubtitle || DEFAULT_MEMORY_BOOK.closingSubtitle),
  });

  return pages;
}

export const DEFAULT_PALETTES = [
  ['#ffd6a5', '#ffa6c1', '#bdb2ff'],
  ['#ffe0b2', '#ffab91', '#f48fb1'],
  ['#b3e5fc', '#ce93d8', '#ffab91'],
  ['#fddb92', '#d1fdff', '#ffb6c1'],
];

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const RESERVED_IDS = new Set([
  'configs',
  'config',
  'api',
  'assets',
  'user-data',
  'src',
  'scripts',
  'js',
  'styles.css',
  'config.js',
  'index.html',
  'photos-manifest.js',
  'agent.md',
  'firebase.json',
  'firestore.rules',
  'firestore.indexes.json',
]);

export function isValidConfigId(id) {
  const clean = String(id || '').trim();
  return ID_PATTERN.test(clean) && !RESERVED_IDS.has(clean.toLowerCase());
}

export function generateShortId(length = 6) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

export function rgbToHex(rgb) {
  if (typeof rgb === 'string') return rgb;
  const [r, g, b] = Array.isArray(rgb) ? rgb : [255, 255, 255];
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex) {
  if (Array.isArray(hex) && hex.length === 3) {
    return hex.map((n) => Math.max(0, Math.min(255, Number(n) || 0)));
  }
  const clean = String(hex || '#ffffff').replace('#', '');
  if (clean.length !== 6) return [255, 255, 255];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

export function normalizeStopsToRgb(stops) {
  if (!Array.isArray(stops) || !stops.length) {
    return DEFAULT_PALETTES[0].map(hexToRgb);
  }
  return stops.map((stop) => {
    if (Array.isArray(stop)) return stop;
    if (typeof stop === 'string') return hexToRgb(stop);
    if (stop && typeof stop === 'object') {
      return [Number(stop.r) || 0, Number(stop.g) || 0, Number(stop.b) || 0];
    }
    return [255, 255, 255];
  });
}

export function normalizeStopsToHex(stops) {
  if (!Array.isArray(stops) || !stops.length) {
    return [...DEFAULT_PALETTES[0]];
  }
  return stops.map((stop) => {
    if (typeof stop === 'string') return stop;
    if (Array.isArray(stop)) return rgbToHex(stop);
    if (stop && typeof stop === 'object') return rgbToHex([stop.r, stop.g, stop.b]);
    return '#ffffff';
  });
}

export function formatTrackTitle(fileName) {
  const leaf = String(fileName || '').split('/').pop() || '';
  const base = leaf
    .replace(/\.[^/.]+$/, '')
    .replace(/^\d+[_-\s]*/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return base || 'Birthday Song';
}

export function getMusicCategories(musicManifest) {
  if (musicManifest && !Array.isArray(musicManifest) && musicManifest.categories) {
    return Object.keys(musicManifest.categories);
  }
  return [];
}

export function resolveMusicTracks(musicManifest, requestedCategory = 'friend') {
  const cleanReq = String(requestedCategory || 'friend').trim().toLowerCase() || 'friend';

  if (Array.isArray(musicManifest)) {
    return {
      category: cleanReq,
      requestedCategory: cleanReq,
      tracks: musicManifest,
      usedFallback: false,
    };
  }

  const categories = (musicManifest && musicManifest.categories) || {};
  const allTracks = Array.isArray(musicManifest && musicManifest.all) ? musicManifest.all : [];

  if (cleanReq === 'all') {
    return {
      category: 'all',
      requestedCategory: 'all',
      tracks: allTracks,
      usedFallback: false,
    };
  }

  const keys = Object.keys(categories);
  const matchedKey = keys.find((k) => k.toLowerCase() === cleanReq);
  if (matchedKey && Array.isArray(categories[matchedKey]) && categories[matchedKey].length > 0) {
    return {
      category: matchedKey,
      requestedCategory: matchedKey,
      tracks: categories[matchedKey],
      usedFallback: false,
    };
  }

  // Fallback when selected category folder currently has 0 tracks (e.g. maa/ or paa/)
  const friendKey = keys.find((k) => k.toLowerCase() === 'friend');
  if (friendKey && Array.isArray(categories[friendKey]) && categories[friendKey].length > 0) {
    return {
      category: friendKey,
      requestedCategory: matchedKey || cleanReq,
      tracks: categories[friendKey],
      usedFallback: Boolean(matchedKey || cleanReq !== 'friend'),
    };
  }

  return {
    category: 'all',
    requestedCategory: matchedKey || cleanReq,
    tracks: allTracks,
    usedFallback: Boolean(allTracks.length && cleanReq !== 'all'),
  };
}

export function normalizePhotoSrc(src) {
  if (!src) return '';
  const clean = String(src).trim();
  if (clean.startsWith('data:') || clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  if (clean.startsWith('/user-data/photos/')) return clean;
  if (clean.startsWith('user-data/photos/')) return `/${clean}`;
  if (clean.startsWith('./user-data/photos/')) return `/${clean.slice(2)}`;
  if (clean.startsWith('/photos/')) return `/user-data${clean}`;
  if (clean.startsWith('./photos/')) return `/user-data/${clean.slice(2)}`;
  if (clean.startsWith('photos/')) return `/user-data/${clean}`;
  return clean.startsWith('/') ? clean : `/${clean.replace(/^\.\//, '')}`;
}

export function getDefaultConfigId(baseConfig) {
  const raw =
    (baseConfig && baseConfig.person && (baseConfig.person.id || baseConfig.person.username)) ||
    (baseConfig && baseConfig.defaultId) ||
    '1';
  const clean = String(raw).trim();
  return ID_PATTERN.test(clean) ? clean : '1';
}

export function parseRoute(pathname, search, baseConfig) {
  const defaultId = getDefaultConfigId(baseConfig);
  const segments = String(pathname || '/')
    .split('/')
    .map((s) => {
      try {
        return decodeURIComponent(s.trim());
      } catch {
        return s.trim();
      }
    })
    .filter(Boolean);

  const params = new URLSearchParams(search || '');
  const queryUser = (params.get('user') || '').trim();

  if (segments.length === 0) {
    if (queryUser && isValidConfigId(queryUser)) {
      return { mode: 'view', id: queryUser, isRoot: false, isValidId: true };
    }
    return { mode: 'view', id: defaultId, isRoot: true, isValidId: true };
  }

  if (segments[0].toLowerCase() === 'configs') {
    if (segments.length === 1) {
      return { mode: 'configs-list', id: null, isRoot: false, isValidId: true };
    }
    const candidate = segments[1];
    return {
      mode: 'configs-edit',
      id: candidate,
      isRoot: false,
      isValidId: segments.length === 2 && isValidConfigId(candidate),
    };
  }

  const candidate = segments[0];
  return {
    mode: 'view',
    id: candidate,
    isRoot: false,
    isValidId: segments.length === 1 && isValidConfigId(candidate),
  };
}

export function isKnownDefaultId(id, baseConfig, manifest) {
  if (!id) return false;
  if (id === getDefaultConfigId(baseConfig)) return true;
  return Boolean(findManifestFolder(manifest, id));
}

export function findManifestFolder(manifest, target) {
  const keys = Object.keys(manifest || {});
  return keys.find((k) => k.toLowerCase() === String(target || '').toLowerCase()) || null;
}

export function resolveChaptersForConfig(cfg, manifest) {
  const configured = Array.isArray(cfg && cfg.photos) ? cfg.photos : [];

  const username = (cfg && cfg.person && cfg.person.username ? cfg.person.username : '').trim();
  const matchedKey = findManifestFolder(manifest, username);
  const folderName = matchedKey || username;
  const files = matchedKey ? manifest[matchedKey] : null;

  if (!files || !files.length) {
    return {
      username: folderName,
      chapters: configured.map((entry, idx) => ({
        ...entry,
        src: entry.uploadId ? '' : normalizePhotoSrc(entry.src),
        gradientStops: normalizeStopsToRgb(
          entry.gradientStops || DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length]
        ),
      })),
    };
  }

  const available = new Set(files);
  const used = new Set();
  const chapters = [];

  // Preserve configured order for both uploaded photos and matching folder photos
  configured.forEach((entry, idx) => {
    if (entry && entry.uploadId) {
      chapters.push({
        ...entry,
        src: '',
        gradientStops: normalizeStopsToRgb(
          entry.gradientStops || DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length]
        ),
      });
      return;
    }

    const fileName = entry.file || (entry.src ? decodeURIComponent(entry.src.split('/').pop()) : '');
    if (fileName && available.has(fileName) && !used.has(fileName)) {
      used.add(fileName);
      chapters.push({
        ...entry,
        fileName,
        id: entry.id || `${folderName}-${fileName}`,
        src: `/user-data/photos/${encodeURIComponent(folderName)}/${encodeURIComponent(fileName)}`,
        gradientStops: normalizeStopsToRgb(
          entry.gradientStops || DEFAULT_PALETTES[chapters.length % DEFAULT_PALETTES.length]
        ),
      });
    }
  });

  // Only auto-populate from manifest folder when no photos were configured at all
  if (!configured.length && cfg.autoPopulateFolder !== false) {
    const totalCount = files.length;
    files.forEach((fileName) => {
      if (used.has(fileName)) return;
      used.add(fileName);
      const idx = chapters.length;
      const num = String(idx + 1).padStart(2, '0');
      const total = String(totalCount).padStart(2, '0');
      chapters.push({
        id: `${folderName}-${fileName}`,
        fileName,
        src: `/user-data/photos/${encodeURIComponent(folderName)}/${encodeURIComponent(fileName)}`,
        label: `${num} / ${total}`,
        caption: '',
        gradientStops: normalizeStopsToRgb(DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length]),
      });
    });
  }

  return { username: folderName, chapters };
}

export function buildDefaultConfigForId(id, baseConfig, manifest) {
  const cloned = structuredClone(baseConfig || {});
  const matchedFolder = findManifestFolder(manifest, id);
  const isDefaultRoot = id === getDefaultConfigId(baseConfig);
  const fallbackFolder =
    (cloned.person && cloned.person.username) || Object.keys(manifest || {})[0] || 'kritee';

  const activeFolder = matchedFolder || (isDefaultRoot ? fallbackFolder : '');

  cloned.person = {
    ...(cloned.person || {}),
    username: activeFolder,
  };

  if (matchedFolder && matchedFolder !== getDefaultConfigId(baseConfig)) {
    const prettyName = matchedFolder
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    cloned.person.name = prettyName || cloned.person.name;
  } else if (!matchedFolder && id && !isDefaultRoot) {
    const prettyName = id
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    cloned.person.name = prettyName || cloned.person.name;
  }

  if (!activeFolder) {
    cloned.photos = [];
    cloned.autoPopulateFolder = false;
  } else {
    // Clear stale folder photos when building a fresh default for another folder
    cloned.photos = (Array.isArray(cloned.photos) ? cloned.photos : []).filter((p) => {
      const f = p.src ? decodeURIComponent(p.src.split('/').pop()) : '';
      return (manifest[activeFolder] || []).includes(f);
    });

    const { chapters } = resolveChaptersForConfig(cloned, manifest);
    cloned.photos = chapters.map((ch) => ({
      id: ch.id,
      src: ch.src,
      label: ch.label || '',
      caption: ch.caption || '',
      gradientStops: normalizeStopsToRgb(ch.gradientStops),
    }));
  }

  if (cloned.ascii && cloned.ascii.gradientTint) {
    cloned.ascii.gradientTint.stops = normalizeStopsToRgb(cloned.ascii.gradientTint.stops);
  }

  cloned.slideshow = {
    autoPlayMs: 5000,
    startAutoPlay: true,
    ...(cloned.slideshow || {}),
  };

  cloned.photoReveal = {
    enabled: true,
    delayMs: 2000,
    fadeDurationMs: 600,
    ...(cloned.photoReveal || {}),
  };

  cloned.music = {
    enabled: true,
    category: 'friend',
    startTrackIndex: 0,
    clipDurationSec: 10,
    ...(cloned.music || {}),
  };

  cloned.celebration = {
    balloonsEnabled: true,
    confettiOnPhotoChange: true,
    heartsEnabled: true,
    ...(cloned.celebration || {}),
  };

  cloned.pandas = {
    enabled: true,
    spritePreset: 'both',
    roamArea: 'viewport',
    spriteSrc:
      '/user-data/sprite_sheet/dancing_panda/Dancing%20Panda%20Animation%20Sprite%20Sheet.png',
    cols: 6,
    rows: 4,
    totalFrames: 24,
    frameWidth: 256,
    frameHeight: 256,
    fps: 12,
    count: 4,
    size: 96,
    speed: 55,
    ...(cloned.pandas || {}),
  };

  cloned.cloth = {
    enabled: true,
    gridSize: 32,
    stiffness: 0.24,
    damping: 0.9,
    pinchRadius: 0.28,
    ...(cloned.cloth || {}),
  };

  cloned.memoryBook = {
    ...DEFAULT_MEMORY_BOOK,
    ...(cloned.memoryBook || {}),
  };

  return cloned;
}

export function mergeConfigWithDefaults(remoteDoc, id, baseConfig, manifest) {
  const defaults = buildDefaultConfigForId(id, baseConfig, manifest);
  if (!remoteDoc || typeof remoteDoc !== 'object') {
    return defaults;
  }

  const merged = {
    ...defaults,
    person: {
      ...(defaults.person || {}),
      ...(remoteDoc.person || {}),
    },
    ascii: {
      ...(defaults.ascii || {}),
      ...(remoteDoc.ascii || {}),
      gradientTint: {
        ...((defaults.ascii && defaults.ascii.gradientTint) || {}),
        ...((remoteDoc.ascii && remoteDoc.ascii.gradientTint) || {}),
      },
    },
    morph: {
      ...(defaults.morph || {}),
      ...(remoteDoc.morph || {}),
    },
    slideshow: {
      ...(defaults.slideshow || {}),
      ...(remoteDoc.slideshow || {}),
    },
    photoReveal: {
      ...(defaults.photoReveal || {}),
      ...(remoteDoc.photoReveal || {}),
    },
    music: {
      ...(defaults.music || {}),
      ...(remoteDoc.music || {}),
    },
    celebration: {
      ...(defaults.celebration || {}),
      ...(remoteDoc.celebration || {}),
    },
    pandas: {
      ...(defaults.pandas || {}),
      ...(remoteDoc.pandas || {}),
    },
    cloth: {
      ...(defaults.cloth || {}),
      ...(remoteDoc.cloth || {}),
    },
    memoryBook: {
      ...(defaults.memoryBook || {}),
      ...(remoteDoc.memoryBook || {}),
    },
    animation: defaults.animation,
  };

  if (merged.ascii && merged.ascii.gradientTint) {
    merged.ascii.gradientTint.stops = normalizeStopsToRgb(merged.ascii.gradientTint.stops);
  }

  if (Array.isArray(remoteDoc.photos)) {
    merged.photos = remoteDoc.photos.map((entry, idx) => ({
      id: String(entry.id || `photo-${idx + 1}`),
      ...(entry.uploadId ? { uploadId: String(entry.uploadId) } : {}),
      src: entry.uploadId ? '' : normalizePhotoSrc(entry.src),
      label: String(entry.label || ''),
      caption: String(entry.caption || ''),
      gradientStops: normalizeStopsToRgb(entry.gradientStops),
    }));
    if (remoteDoc.photos.length === 0) {
      merged.autoPopulateFolder = false;
    }
  }

  return merged;
}

export function buildRootShowcaseConfig(baseConfig, manifest) {
  const defaults = buildDefaultConfigForId(getDefaultConfigId(baseConfig), baseConfig, manifest);
  const sc = (baseConfig && baseConfig.showcasePerson) || {};
  const folder =
    findManifestFolder(manifest, sc.username) ||
    (defaults.person && defaults.person.username) ||
    Object.keys(manifest || {})[0] ||
    '';

  const showcase = {
    ...defaults,
    person: {
      ...(defaults.person || {}),
      name: sc.name !== undefined ? String(sc.name) : '',
      username: folder,
      headline: sc.headline || 'Surprise Your Loved Ones',
      eyebrow: sc.eyebrow || 'Interactive ASCII Surprise Card',
      wishes:
        sc.wishes ||
        'Turn favorite photos into living ASCII art that reveals real memories — with WebGL cloth physics, dancing sprites, music, and confetti.',
      personalMessage:
        sc.personalMessage ||
        'Open "Customize & Try Free" below to personalize this message, try your own photos locally, and generate a shareable link.',
      from: sc.from !== undefined ? String(sc.from) : '— Built with love & open source',
      letterStyle: normalizeLetterStyle(
        sc.letterStyle !== undefined ? sc.letterStyle : defaults.person && defaults.person.letterStyle
      ),
      letterAnimation:
        sc.letterAnimation !== undefined
          ? sc.letterAnimation !== false
          : !(defaults.person && defaults.person.letterAnimation === false),
      letterHandSize: normalizeLetterHandSize(
        sc.letterHandSize !== undefined
          ? sc.letterHandSize
          : defaults.person && defaults.person.letterHandSize
      ),
    },
  };

  if (folder && folder !== (defaults.person && defaults.person.username)) {
    const { chapters } = resolveChaptersForConfig(
      { person: { username: folder }, photos: [] },
      manifest
    );
    showcase.photos = chapters.map((ch) => ({
      id: ch.id,
      src: ch.src,
      label: ch.label || '',
      caption: ch.caption || '',
      gradientStops: normalizeStopsToRgb(ch.gradientStops),
    }));
  }

  return showcase;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeShareConfig(configObj) {
  const person = (configObj && configObj.person) || {};
  const slideshow = (configObj && configObj.slideshow) || {};
  const photoReveal = (configObj && configObj.photoReveal) || {};
  const music = (configObj && configObj.music) || {};
  const celebration = (configObj && configObj.celebration) || {};
  const pandas = (configObj && configObj.pandas) || {};
  const cloth = (configObj && configObj.cloth) || {};
  const memoryBook = (configObj && configObj.memoryBook) || {};

  const payload = {
    v: 1,
    p: {
      n: String(person.name || '').slice(0, 120),
      h: String(person.headline || '').slice(0, 140),
      e: String(person.eyebrow || '').slice(0, 140),
      w: String(person.wishes || '').slice(0, 800),
      m: String(person.personalMessage || '').slice(0, 1000),
      f: String(person.from || '').slice(0, 120),
      u: String(person.username || '').slice(0, 80),
      l: normalizeLetterStyle(person.letterStyle),
      la: person.letterAnimation !== false,
      hs: normalizeLetterHandSize(person.letterHandSize),
    },
    o: {
      sa: slideshow.startAutoPlay !== false,
      si: Number.isFinite(Number(slideshow.autoPlayMs)) ? Number(slideshow.autoPlayMs) : 5000,
      rd: Number.isFinite(Number(photoReveal.delayMs)) ? Number(photoReveal.delayMs) : 2000,
      re: photoReveal.enabled !== false,
      me: music.enabled !== false,
      mg: String(music.category || 'friend').slice(0, 40),
      ms: Math.max(0, Number(music.startTrackIndex) || 0),
      mc: Number.isFinite(Number(music.clipDurationSec)) ? Number(music.clipDurationSec) : 10,
      be: celebration.balloonsEnabled !== false,
      ce: celebration.confettiOnPhotoChange !== false,
      he: celebration.heartsEnabled !== false,
      pe: pandas.enabled !== false,
      pp: ['both', 'dancing_panda', 'purple_butterfly'].includes(pandas.spritePreset)
        ? pandas.spritePreset
        : 'both',
      pr: pandas.roamArea === 'portrait' ? 'portrait' : 'viewport',
      cl: cloth.enabled !== false,
    },
    mb: {
      en: memoryBook.enabled !== false,
      ap: memoryBook.autoPlayPages !== false,
      pd: Number.isFinite(Number(memoryBook.pageDurationMs))
        ? Number(memoryBook.pageDurationMs)
        : 4500,
      gb: Number.isFinite(Number(memoryBook.glitterParticles))
        ? Number(memoryBook.glitterParticles)
        : 1800,
      bs: Math.max(0, Number(memoryBook.bestSongTrackIndex) || 0),
      mm: memoryBook.musicMode === 'best_song' ? 'best_song' : 'playlist',
      fe: memoryBook.fairyEnabled !== false,
      fc: normalizeFairyCount(memoryBook.fairyCount),
      fp: normalizePuzzlePieces(memoryBook.puzzlePieces),
      fs: normalizeFairySpeed(memoryBook.fairySpeed),
      fz: Math.min(
        160,
        Math.max(48, Number.isFinite(Number(memoryBook.fairySize)) ? Math.round(Number(memoryBook.fairySize)) : 92)
      ),
      ct: String(memoryBook.coverTitle || '').slice(0, 120),
      iq: String(memoryBook.introQuote || '').slice(0, 320),
      lt: String(memoryBook.closingTitle || '').slice(0, 120),
      ls: String(memoryBook.closingSubtitle || '').slice(0, 200),
    },
  };

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeShareConfig(hashOrToken) {
  if (!hashOrToken) return null;
  let raw = String(hashOrToken).trim();
  if (raw.startsWith('#')) raw = raw.slice(1);
  if (raw.startsWith('c=')) {
    raw = raw.slice(2);
  } else if (raw.includes('c=')) {
    const params = new URLSearchParams(raw);
    raw = params.get('c') || '';
  }
  if (!raw || raw.length > 12000) return null;

  try {
    const bytes = base64UrlToBytes(raw);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1 || !parsed.p) return null;

    const p = parsed.p;
    const o = parsed.o || {};
    const mb = parsed.mb || {};
    return {
      person: {
        name: String(p.n || ''),
        headline: String(p.h || 'Happy Birthday'),
        eyebrow: String(p.e || ''),
        wishes: String(p.w || ''),
        personalMessage: String(p.m || ''),
        from: String(p.f || ''),
        username: String(p.u || ''),
        letterStyle: normalizeLetterStyle(p.l),
        letterAnimation: p.la !== false,
        letterHandSize: normalizeLetterHandSize(p.hs),
      },
      slideshow: {
        startAutoPlay: o.sa !== false,
        autoPlayMs: normalizeSlideChangeMs(o.si),
      },
      photoReveal: {
        enabled: o.re !== false,
        delayMs: Math.min(
          30000,
          Math.max(0, Number.isFinite(Number(o.rd)) ? Number(o.rd) : 2000)
        ),
      },
      music: {
        enabled: o.me !== false,
        category: String(o.mg || 'friend').slice(0, 40) || 'friend',
        startTrackIndex: Math.max(0, Number(o.ms) || 0),
        clipDurationSec: Math.min(
          600,
          Math.max(0, Number.isFinite(Number(o.mc)) ? Number(o.mc) : 10)
        ),
      },
      celebration: {
        balloonsEnabled: o.be !== false,
        confettiOnPhotoChange: o.ce !== false,
        heartsEnabled: o.he !== false,
      },
      pandas: {
        enabled: o.pe !== false,
        spritePreset: ['both', 'dancing_panda', 'purple_butterfly'].includes(o.pp)
          ? o.pp
          : 'both',
        roamArea: o.pr === 'portrait' ? 'portrait' : 'viewport',
      },
      cloth: {
        enabled: o.cl !== false,
      },
      memoryBook: {
        enabled: mb.en !== false,
        autoPlayPages: mb.ap !== false,
        pageDurationMs: normalizeBookPageMs(mb.pd),
        glitterParticles: Math.min(
          5000,
          Math.max(0, Number.isFinite(Number(mb.gb)) ? Math.round(Number(mb.gb)) : 1800)
        ),
        bestSongTrackIndex: Math.max(0, Number(mb.bs) || 0),
        musicMode: mb.mm === 'best_song' ? 'best_song' : 'playlist',
        fairyEnabled: mb.fe !== false,
        fairyCount: normalizeFairyCount(mb.fc),
        puzzlePieces: normalizePuzzlePieces(mb.fp),
        fairySpeed: normalizeFairySpeed(mb.fs),
        fairySize: Math.min(
          160,
          Math.max(48, Number.isFinite(Number(mb.fz)) ? Math.round(Number(mb.fz)) : 92)
        ),
        coverTitle: String(mb.ct || DEFAULT_MEMORY_BOOK.coverTitle),
        introQuote: String(mb.iq || DEFAULT_MEMORY_BOOK.introQuote),
        closingTitle: String(mb.lt || DEFAULT_MEMORY_BOOK.closingTitle),
        closingSubtitle: String(mb.ls || DEFAULT_MEMORY_BOOK.closingSubtitle),
      },
    };
  } catch {
    return null;
  }
}

export function mergeClientDraftConfig(clientOverride, baseConfig, manifest) {
  const showcase = buildRootShowcaseConfig(baseConfig, manifest);
  if (!clientOverride || typeof clientOverride !== 'object') {
    return showcase;
  }

  const merged = {
    ...showcase,
    person: {
      ...(showcase.person || {}),
      ...(clientOverride.person || {}),
    },
    slideshow: {
      ...(showcase.slideshow || {}),
      ...(clientOverride.slideshow || {}),
    },
    photoReveal: {
      ...(showcase.photoReveal || {}),
      ...(clientOverride.photoReveal || {}),
    },
    music: {
      ...(showcase.music || {}),
      ...(clientOverride.music || {}),
    },
    celebration: {
      ...(showcase.celebration || {}),
      ...(clientOverride.celebration || {}),
    },
    pandas: {
      ...(showcase.pandas || {}),
      ...(clientOverride.pandas || {}),
    },
    cloth: {
      ...(showcase.cloth || {}),
      ...(clientOverride.cloth || {}),
    },
    memoryBook: {
      ...(showcase.memoryBook || {}),
      ...(clientOverride.memoryBook || {}),
    },
  };

  if (Array.isArray(clientOverride.photos) && clientOverride.photos.length > 0) {
    merged.photos = clientOverride.photos.map((entry, idx) => ({
      id: String(entry.id || `local-${idx + 1}`),
      src: normalizePhotoSrc(entry.src),
      label: String(entry.label || ''),
      caption: String(entry.caption || ''),
      gradientStops: normalizeStopsToRgb(
        entry.gradientStops || DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length]
      ),
    }));
  }

  return merged;
}

export function serializeConfigForFirestore(configObj, id, user) {
  const person = configObj.person || {};
  const photos = Array.isArray(configObj.photos) ? configObj.photos : [];
  const ascii = configObj.ascii || {};
  const morph = configObj.morph || {};
  const slideshow = configObj.slideshow || {};
  const photoReveal = configObj.photoReveal || {};
  const music = configObj.music || {};
  const celebration = configObj.celebration || {};
  const pandas = configObj.pandas || {};
  const cloth = configObj.cloth || {};
  const memoryBook = configObj.memoryBook || {};

  return {
    id,
    person: {
      name: String(person.name || '').slice(0, 160),
      username: String(person.username || '').slice(0, 160),
      headline: String(person.headline || '').slice(0, 160),
      eyebrow: String(person.eyebrow || '').slice(0, 160),
      wishes: String(person.wishes || '').slice(0, 2000),
      personalMessage: String(person.personalMessage || '').slice(0, 2000),
      from: String(person.from || '').slice(0, 160),
      letterStyle: normalizeLetterStyle(person.letterStyle),
      letterAnimation: person.letterAnimation !== false,
      letterHandSize: normalizeLetterHandSize(person.letterHandSize),
    },
    photos: photos.slice(0, 50).map((p, idx) => ({
      id: String(p.id || `photo-${idx + 1}`).slice(0, 100),
      ...(p.uploadId ? { uploadId: String(p.uploadId).slice(0, 80) } : {}),
      src: p.uploadId ? '' : normalizePhotoSrc(p.src).slice(0, 300),
      label: String(p.label || '').slice(0, 120),
      caption: String(p.caption || '').slice(0, 500),
      gradientStops: normalizeStopsToHex(p.gradientStops).slice(0, 3),
    })),
    ascii: {
      charset: String(ascii.charset || ' .,:;+*?%S#@').slice(0, 100),
      brightness: Number(ascii.brightness) || 1.08,
      contrast: Number(ascii.contrast) || 1.2,
      glowAlpha: Number(ascii.glowAlpha) || 0,
      gradientTint: {
        enabled: ascii.gradientTint ? Boolean(ascii.gradientTint.enabled) : true,
        strength: Number(ascii.gradientTint && ascii.gradientTint.strength) || 0.34,
        stops: normalizeStopsToHex(ascii.gradientTint && ascii.gradientTint.stops).slice(0, 3),
      },
    },
    morph: {
      durationMs: Number(morph.durationMs) || 1350,
      swirlPx: Number(morph.swirlPx) || 0,
    },
    slideshow: {
      autoPlayMs: normalizeSlideChangeMs(slideshow.autoPlayMs),
      startAutoPlay: slideshow.startAutoPlay !== false,
    },
    photoReveal: {
      enabled: photoReveal.enabled !== false,
      delayMs: Math.min(
        30000,
        Math.max(0, Number.isFinite(Number(photoReveal.delayMs)) ? Number(photoReveal.delayMs) : 2000)
      ),
      fadeDurationMs: Math.min(
        10000,
        Math.max(
          0,
          Number.isFinite(Number(photoReveal.fadeDurationMs))
            ? Number(photoReveal.fadeDurationMs)
            : 600
        )
      ),
    },
    music: {
      enabled: music.enabled !== false,
      category: String(music.category || 'friend').slice(0, 64) || 'friend',
      startTrackIndex: Math.max(0, Number(music.startTrackIndex) || 0),
      clipDurationSec: Math.min(
        600,
        Math.max(0, Number.isFinite(Number(music.clipDurationSec)) ? Number(music.clipDurationSec) : 10)
      ),
    },
    celebration: {
      balloonsEnabled: celebration.balloonsEnabled !== false,
      confettiOnPhotoChange: celebration.confettiOnPhotoChange !== false,
      heartsEnabled: celebration.heartsEnabled !== false,
    },
    pandas: {
      enabled: pandas.enabled !== false,
      spritePreset: ['both', 'dancing_panda', 'purple_butterfly'].includes(pandas.spritePreset)
        ? pandas.spritePreset
        : 'both',
      roamArea: pandas.roamArea === 'portrait' ? 'portrait' : 'viewport',
      count: Math.min(12, Math.max(1, Number(pandas.count) || 4)),
      fps: Math.min(30, Math.max(4, Number(pandas.fps) || 12)),
      size: Math.min(200, Math.max(40, Number(pandas.size) || 96)),
      speed: Math.min(220, Math.max(0, Number.isFinite(Number(pandas.speed)) ? Number(pandas.speed) : 55)),
    },
    cloth: {
      enabled: cloth.enabled !== false,
      stiffness: Math.min(0.6, Math.max(0.05, Number(cloth.stiffness) || 0.24)),
    },
    memoryBook: {
      enabled: memoryBook.enabled !== false,
      autoPlayPages: memoryBook.autoPlayPages !== false,
      pageDurationMs: normalizeBookPageMs(memoryBook.pageDurationMs),
      glitterParticles: Math.min(
        5000,
        Math.max(
          0,
          Number.isFinite(Number(memoryBook.glitterParticles))
            ? Math.round(Number(memoryBook.glitterParticles))
            : 1800
        )
      ),
      bestSongTrackIndex: Math.max(0, Number(memoryBook.bestSongTrackIndex) || 0),
      musicMode: memoryBook.musicMode === 'best_song' ? 'best_song' : 'playlist',
      fairyEnabled: memoryBook.fairyEnabled !== false,
      fairyCount: normalizeFairyCount(memoryBook.fairyCount),
      puzzlePieces: normalizePuzzlePieces(memoryBook.puzzlePieces),
      fairySpeed: normalizeFairySpeed(memoryBook.fairySpeed),
      fairySize: Math.min(
        160,
        Math.max(48, Number.isFinite(Number(memoryBook.fairySize)) ? Math.round(Number(memoryBook.fairySize)) : 92)
      ),
      coverTitle: String(memoryBook.coverTitle || DEFAULT_MEMORY_BOOK.coverTitle).slice(0, 120),
      introQuote: String(memoryBook.introQuote || DEFAULT_MEMORY_BOOK.introQuote).slice(0, 400),
      closingTitle: String(memoryBook.closingTitle || DEFAULT_MEMORY_BOOK.closingTitle).slice(
        0,
        120
      ),
      closingSubtitle: String(
        memoryBook.closingSubtitle || DEFAULT_MEMORY_BOOK.closingSubtitle
      ).slice(0, 200),
    },
    updatedByUid: user.uid,
  };
}
