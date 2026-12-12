/**
 * ============================================================================
 * DEFAULT BIRTHDAY SURPRISE CONFIGURATION
 * Used as the default template for /{id} and /{id}/config when no Firestore
 * document exists yet (or when clicking "Reset Default" in /{id}/config).
 * ============================================================================
 */
window.BIRTHDAY_CONFIG = {
  /**
   * 1. BIRTHDAY PERSON & YOUR MESSAGE
   * --------------------------------------------------------------------------
   * - name:            Recipient's name (leave '' for just "Happy Birthday")
   * - username:        Folder inside ./photos/ to render (e.g. 'kritee' or 'butterfly_hashira')
   *                    After adding new folders/photos, run: node scripts/sync-photos.mjs
   * - headline:        Main greeting text
   * - eyebrow:         Small uppercase label above the greeting
   * - wishes:          Short birthday wish shown directly under the headline
   * - personalMessage: Your longer personal note to them
   * - from:            Optional sign-off (e.g. '— Always, Your Name')
   */
  person: {
    name: 'shinobu',
    id: '1',
    username: 'butterfly_hashira',
    headline: 'Happy Birthday Cuttie',
    eyebrow: 'A Little Surprise For You',
    wishes: 'May this year bring you calm mornings, loud laughter, and everything your heart hopes for.',
    personalMessage:
      'Thank you for every memory we have shared over the years. Hover or tap the portrait to make waves through each moment.',
    from: '— With love',
    letterStyle: 'parchment', // 'parchment' (code antique scroll) | 'image' (rottern-latter) | 'minimal'
    letterAnimation: true, // unroll scroll + hand/quill writing animation
    letterHandSize: 104, // pixel size of assets/hand.svg while writing (56 - 200)
  },

  /**
   * 1B. ROOT "/" PUBLIC SHOWCASE COPY
   * Shown on "/" (and client-only Try Free mode) while /{id} uses Firestore or person above.
   */
  showcasePerson: {
    name: '',
    username: 'butterfly_hashira',
    headline: 'Surprise Your Loved Ones',
    eyebrow: 'Interactive ASCII Surprise Card',
    wishes:
      'Turn favorite photos into living ASCII art that reveals real memories — with WebGL cloth physics, dancing sprites, music, and confetti.',
    personalMessage:
      'Want to make one for someone special? Open "Customize & Try Free" below to edit this message, upload photos in your browser, and share a link — completely free.',
    from: '— Built with love & open source',
    letterStyle: 'parchment',
    letterAnimation: true,
    letterHandSize: 104,
  },

  /**
   * 2. PHOTOS / MEMORY CHAPTERS
   * --------------------------------------------------------------------------
   * Add, remove, or reorder entries here.
   * - src:           Path to the image file inside ./photos/
   * - label:         Short date or chapter tag shown above the photo caption
   * - caption:       Short line describing this specific photo/memory
   * - gradientStops: Optional 3-color [R, G, B] tint palette for this photo
   */
  photos: [
    {
      id: '2017-oct',
      src: '/user-data/photos/kritee/IMG_20171019_201633.jpg',
      label: '01 · Oct 2017',
      caption: 'Where some of the earliest favorite memories began.',
      gradientStops: [
        [255, 214, 165],
        [255, 166, 193],
        [189, 178, 255],
      ],
    },
    {
      id: '2019-apr',
      src: '/user-data/photos/kritee/IMG_20190429_125617.jpg',
      label: '02 · Apr 2019',
      caption: 'Sunlit afternoons that still feel like yesterday.',
      gradientStops: [
        [255, 224, 178],
        [255, 171, 145],
        [244, 143, 177],
      ],
    },
    {
      id: '2019-jun',
      src: '/user-data/photos/kritee/IMG_20190621_174433.jpg',
      label: '03 · Jun 2019',
      caption: 'Golden hour smiles and effortless days.',
      gradientStops: [
        [255, 236, 179],
        [255, 183, 77],
        [255, 138, 128],
      ],
    },
    {
      id: '2020-nov-1',
      src: '/user-data/photos/kritee/IMG-20201117-WA0003.jpg',
      label: '04 · Nov 2020',
      caption: 'Little moments worth holding onto forever.',
      gradientStops: [
        [179, 229, 252],
        [206, 147, 216],
        [255, 171, 145],
      ],
    },
    {
      id: '2020-nov-2',
      src: '/user-data/photos/kritee/IMG-20201129-WA0008.jpg',
      label: '05 · Nov 2020',
      caption: 'Always finding reasons to smile together.',
      gradientStops: [
        [255, 205, 210],
        [225, 190, 231],
        [179, 157, 219],
      ],
    },
    {
      id: '2020-dec-1',
      src: '/user-data/photos/kritee/IMG-20201225-WA0000.jpg',
      label: '06 · Dec 2020',
      caption: 'Winter warmth and festive light.',
      gradientStops: [
        [255, 229, 180],
        [255, 154, 158],
        [161, 196, 253],
      ],
    },
    {
      id: '2020-dec-2',
      src: '/user-data/photos/kritee/IMG-20201225-WA0001.jpg',
      label: '07 · Dec 2020',
      caption: 'Keeping the celebration glowing.',
      gradientStops: [
        [253, 219, 146],
        [209, 253, 255],
        [255, 182, 193],
      ],
    },
    {
      id: 'memory-8',
      src: '/user-data/photos/kritee/bfd39b3bd2f24093afb775388b290250.jpg',
      label: '08 · Favorite Frame',
      caption: 'A frame that never gets old.',
      gradientStops: [
        [255, 214, 165],
        [255, 173, 173],
        [160, 196, 255],
      ],
    },
    {
      id: '2026-may',
      src: '/user-data/photos/kritee/Screenshot_20260531_113404_Instagram.jpg',
      label: '09 · 2026',
      caption: 'Here is to everything waiting ahead for you.',
      gradientStops: [
        [255, 241, 208],
        [255, 181, 216],
        [189, 178, 255],
      ],
    },
  ],

  /**
   * 3. VISUAL, MORPH & RIPPLE SETTINGS (Optional fine-tuning)
   * --------------------------------------------------------------------------
   */
  ascii: {
    charset: ' .,:;+*?%S#@',
    maxColumns: 122,
    minColumns: 58,
    charAspectRatio: 0.54,
    brightness: 1.08,
    contrast: 1.2,
    minLuminanceThreshold: 0.04,
    colorSaturationBoost: 1.12,
    gradientTint: {
      enabled: true,
      strength: 0.34,
      stops: [
        [255, 214, 165],
        [255, 166, 193],
        [189, 178, 255],
      ],
    },
    vignetteStrength: 0.5,
    glowAlpha: 0.22,
  },

  morph: {
    durationMs: 1350,
    swirlPx: 32,
  },

  slideshow: {
    autoPlayMs: 5000, // Change image every 5s continuously by default
    startAutoPlay: true, // Continuous slideshow enabled on load (can toggle via options)
  },

  photoReveal: {
    enabled: true, // Automatically convert ASCII portrait to the normal photo
    delayMs: 2000, // Wait 2s after ASCII renders/morphs before converting
    fadeDurationMs: 600, // Crossfade duration into the normal photo
  },

  music: {
    enabled: true, // Songs enabled by default (can toggle via options)
    category: 'friend', // Folder inside /user-data/music/: 'friend' | 'crush' | 'maa' | 'paa' | 'all'
    startTrackIndex: 0,
    clipDurationSec: 10, // Play first 10s of each song (set 0 for full song)
  },

  celebration: {
    balloonsEnabled: true, // Floating balloons along the top edge
    confettiOnPhotoChange: true, // Pops balloons & showers confetti when switching photos
    heartsEnabled: true, // Little cute hearts falling softly over the portrait
    beatSyncEnabled: true, // Pops balloons & party poppers on strong song beats / drops
    beatSensitivity: 'medium', // 'low' | 'medium' | 'high'
  },

  pandas: {
    enabled: true, // Roaming animated sprites from user-data/sprite_sheet
    spritePreset: 'both', // 'both' | 'dancing_panda' | 'purple_butterfly'
    roamArea: 'viewport', // 'viewport' | 'portrait' (full viewport with padding vs around ASCII)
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
  },

  cloth: {
    enabled: true, // WebGL Verlet cloth pinch/drag animation on portrait
    gridSize: 32,
    stiffness: 0.24,
    damping: 0.9,
    pinchRadius: 0.28,
  },

  memoryBook: {
    enabled: true, // Opens "A Little Book of Memories" automatically after slideshow plays through all photos
    coverTitle: 'A Little Book of Memories',
    introQuote:
      'A collection of beautiful moments, little smiles, and memories worth cherishing forever.',
    closingTitle: 'More Beautiful Moments Ahead',
    closingSubtitle: 'Wishing you countless reasons to smile.',
    pageDurationMs: 4500,
    autoPlayPages: true,
    glitterParticles: 1800, // Configurable glitter particle count per page flip (0–5000)
    musicMode: 'playlist', // 'playlist' (whole category playlist) | 'best_song' (single looped track)
    bestSongTrackIndex: 0, // Starting/favorite song index from selected music category
    fairyEnabled: true, // Fairies overlap turns casting wand magic on amoeba puzzle pieces
    fairyCount: 4, // Number of fairies (1–12); when puzzlePieces is 0, also sets piece count
    puzzlePieces: 0, // 0 = Auto (matches fairyCount), or fixed: 2 | 3 | 4 | 6 | 8 | 9 | 12
    fairySpeed: 1, // Animation speed multiplier (0.4 = slower, 3.0 = faster)
    fairySize: 92, // Base fairy size in px (48–160, scales by screen)
  },

  animation: {
    revealDurationMs: 1600,
    messageDelayMs: 850,
  },
};
