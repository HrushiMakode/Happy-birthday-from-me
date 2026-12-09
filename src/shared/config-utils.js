export const AUTHORIZED_EDITOR_EMAILS = [
  'makoderakhi@gmail.com',
  'makodehrushikesh@gmail.com',
];

export function isAuthorizedEditorEmail(email) {
  if (!email) return false;
  return AUTHORIZED_EDITOR_EMAILS.includes(String(email).trim().toLowerCase());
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
  const base = String(fileName || '')
    .replace(/\.[^/.]+$/, '')
    .replace(/^\d+[_-\s]*/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return base || 'Birthday Song';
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
    const id = isValidConfigId(queryUser) ? queryUser : defaultId;
    return { mode: 'view', id, isRoot: true, isValidId: true };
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
    if (matchedFolder) {
      cloned.photos = (Array.isArray(cloned.photos) ? cloned.photos : []).filter((p) => {
        const f = p.src ? decodeURIComponent(p.src.split('/').pop()) : '';
        return (manifest[matchedFolder] || []).includes(f);
      });
    }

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

  cloned.photoReveal = {
    enabled: true,
    delayMs: 2000,
    fadeDurationMs: 600,
    ...(cloned.photoReveal || {}),
  };

  cloned.music = {
    enabled: true,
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
      autoPlayMs: Number(slideshow.autoPlayMs) || 5500,
      startAutoPlay: Boolean(slideshow.startAutoPlay),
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
      count: Math.min(12, Math.max(1, Number(pandas.count) || 4)),
      fps: Math.min(30, Math.max(4, Number(pandas.fps) || 12)),
      size: Math.min(200, Math.max(40, Number(pandas.size) || 96)),
      speed: Math.min(220, Math.max(0, Number.isFinite(Number(pandas.speed)) ? Number(pandas.speed) : 55)),
    },
    cloth: {
      enabled: cloth.enabled !== false,
      stiffness: Math.min(0.6, Math.max(0.05, Number(cloth.stiffness) || 0.24)),
    },
    updatedByUid: user.uid,
  };
}
