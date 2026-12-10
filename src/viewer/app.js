import { CelebrationController } from '../effects/celebration.js';
import {
  CLIENT_AUTO_OPEN_KEY,
  initClientStudio,
  resolveRootClientConfig,
} from './client-studio.js';
import { ClothMeshController } from './cloth-mesh.js';
import {
  formatTrackTitle,
  isKnownDefaultId,
  mergeConfigWithDefaults,
  normalizeLetterHandSize,
  normalizeLetterStyle,
  normalizeSlideChangeMs,
  parseRoute,
  resolveChaptersForConfig,
  resolveMusicTracks,
} from '../shared/config-utils.js';
import { DancingPandasController } from '../effects/dancing-pandas.js';
import { fetchConfigDoc, fetchUploadedPhoto } from '../shared/firebase-client.js';
import { HeartsOverlayController } from '../effects/hearts.js';
import { LetterQuillController } from './letter-quill.js';
import { MemoryBookController } from './memory-book.js';
import { MusicPlayer } from './music-player.js';

const baseConfig = window.BIRTHDAY_CONFIG || {};
const manifest = window.PHOTO_MANIFEST || {};
const musicManifest = window.MUSIC_MANIFEST || { categories: {}, all: [] };
const spriteManifest = window.SPRITE_MANIFEST || {};

const introOverlay = document.getElementById('intro-overlay');
const introEyebrow = document.getElementById('intro-eyebrow');
const introHeadline = document.getElementById('intro-headline');
const btnOpenSurprise = document.getElementById('btn-open-surprise');

const stageEl = document.getElementById('stage');
const pandaCanvasEl = document.getElementById('panda-canvas');
const balloonBarEl = document.getElementById('balloon-bar');
const popperLeftEl = document.getElementById('popper-left');
const popperRightEl = document.getElementById('popper-right');
const confettiCanvasEl = document.getElementById('confetti-canvas');

const canvas = document.getElementById('ascii-canvas');
const heartsCanvasEl = document.getElementById('hearts-canvas');
const portraitWrap = document.querySelector('.portrait-wrap');
const mobileSwipeHintEl = document.getElementById('mobile-swipe-hint');
const statusNote = document.getElementById('status-note');
const messageBlock = document.getElementById('message-block');

const eyebrowEl = document.getElementById('copy-eyebrow');
const headlineEl = document.getElementById('copy-headline');
const letterScrollEl = document.getElementById('letter-scroll');
const letterPaperEl = letterScrollEl ? letterScrollEl.querySelector('.letter-paper') : null;
const letterHandEl = document.getElementById('letter-hand');
const letterWaxSealBtn = document.getElementById('letter-wax-seal');
const letterReplayBtn = document.getElementById('letter-replay-btn');
const wishesEl = document.getElementById('copy-wishes');
const personalNoteEl = document.getElementById('personal-note');
const personalMsgEl = document.getElementById('copy-personal-message');
const fromEl = document.getElementById('copy-from');

const chapterPanelEl = document.getElementById('chapter-panel');
const chapterTextEl = document.getElementById('chapter-text');
const chapterLabelEl = document.getElementById('chapter-label');
const chapterCaptionEl = document.getElementById('chapter-caption');
const chapterLiveEl = document.getElementById('chapter-live-announcer');
const chapterNavEl = document.getElementById('chapter-nav');
const chapterDotsEl = document.getElementById('chapter-dots');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnAuto = document.getElementById('btn-auto');

const musicBarEl = document.getElementById('music-bar');
const btnMusicToggle = document.getElementById('btn-music-toggle');
const musicTitleEl = document.getElementById('music-title');
const btnMusicNext = document.getElementById('btn-music-next');
const btnOpenBook = document.getElementById('btn-open-book');
const memoryBookOverlayEl = document.getElementById('memory-book-overlay');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const letterQuill = new LetterQuillController({
  scrollEl: letterScrollEl,
  paperEl: letterPaperEl,
  handEl: letterHandEl,
  waxSealBtn: letterWaxSealBtn,
  replayBtn: letterReplayBtn,
  wishesEl,
  personalMsgEl,
  fromEl,
  reducedMotion: prefersReducedMotion,
});

const imageCache = new Map();
let activeIndex = 0;
let autoTimer = null;
let isAutoPlaying = false;
let swapTimer = null;

function applyPersonCopy(cfg) {
  const person = cfg.person || {};
  const headlineBase = person.headline || 'Happy Birthday';
  const trimmedName = person.name && person.name.trim();
  const fullHeadline = trimmedName ? `${headlineBase}, ${trimmedName}` : headlineBase;

  introEyebrow.textContent = person.eyebrow || 'A Birthday Surprise';
  introHeadline.textContent = fullHeadline;

  eyebrowEl.textContent = person.eyebrow || '';
  eyebrowEl.hidden = !person.eyebrow;

  headlineEl.textContent = fullHeadline;
  document.title = fullHeadline;

  wishesEl.hidden = !person.wishes;

  const hasPersonal = Boolean(person.personalMessage || person.from);
  personalNoteEl.hidden = !hasPersonal;
  personalMsgEl.hidden = !person.personalMessage;
  fromEl.hidden = !person.from;

  const letterStyle = normalizeLetterStyle(person.letterStyle);
  letterQuill.configure({
    style: letterStyle,
    animated: person.letterAnimation !== false,
    handSize: normalizeLetterHandSize(person.letterHandSize),
    wishes: person.wishes || '',
    personalMessage: person.personalMessage || '',
    from: person.from || '',
  });

  if (letterScrollEl) {
    letterScrollEl.hidden = !person.wishes && !hasPersonal;
  }
}

function applyAmbientPalette(chapter, cfg) {
  const stops =
    (chapter && chapter.gradientStops) ||
    (cfg.ascii && cfg.ascii.gradientTint && cfg.ascii.gradientTint.stops);
  if (!stops || stops.length < 2) return;

  const warm = stops[0];
  const cool = stops[stops.length - 1];
  document.documentElement.style.setProperty(
    '--accent-warm',
    `rgba(${warm[0]}, ${warm[1]}, ${warm[2]}, 0.16)`
  );
  document.documentElement.style.setProperty(
    '--accent-cool',
    `rgba(${cool[0]}, ${cool[1]}, ${cool[2]}, 0.11)`
  );
}

function showStatus(text) {
  statusNote.textContent = text;
  statusNote.hidden = false;
}

function hideStatus() {
  statusNote.hidden = true;
}

function revealMessage() {
  messageBlock.classList.add('is-visible');
  messageBlock.setAttribute('aria-hidden', 'false');
  letterQuill.playReveal();
}

function getChapterCacheKey(chapter) {
  return chapter.uploadId ? `upload:${chapter.uploadId}` : chapter.src;
}

async function loadChapterImage(chapter, routeId) {
  const cacheKey = getChapterCacheKey(chapter);
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey);
  }

  let resolvedSrc = chapter.src;
  if (chapter.uploadId) {
    resolvedSrc = await fetchUploadedPhoto(routeId, chapter.uploadId);
    if (!resolvedSrc) {
      throw new Error(`Uploaded photo not found (${chapter.uploadId})`);
    }
  }

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Unable to load photo at ${resolvedSrc}`));
    el.src = resolvedSrc;
  });

  imageCache.set(cacheKey, img);
  return img;
}

function updateChapterUI(chapter, immediate) {
  if (!chapter) return;

  const dots = chapterDotsEl.querySelectorAll('.chapter-dot');
  dots.forEach((dot, idx) => {
    const isCurrent = idx === activeIndex;
    dot.classList.toggle('is-active', isCurrent);
    dot.setAttribute('aria-selected', String(isCurrent));
  });

  canvas.setAttribute(
    'aria-label',
    chapter.caption || chapter.label || 'Birthday memory in ASCII art'
  );

  if (chapterLiveEl && !immediate) {
    const pos = `${activeIndex + 1} of ${chapterDotsEl.querySelectorAll('.chapter-dot').length || 1}`;
    const details = [chapter.label, chapter.caption].filter(Boolean).join(' — ');
    chapterLiveEl.textContent = details ? `Memory ${pos}: ${details}` : `Memory ${pos}`;
  }

  const setCopy = () => {
    chapterLabelEl.textContent = chapter.label || '';
    chapterLabelEl.hidden = !chapter.label;
    chapterCaptionEl.textContent = chapter.caption || '';
    chapterCaptionEl.hidden = !chapter.caption;
    chapterTextEl.classList.remove('is-swapping');
  };

  if (immediate || prefersReducedMotion) {
    setCopy();
    return;
  }

  window.clearTimeout(swapTimer);
  chapterTextEl.classList.add('is-swapping');
  swapTimer = window.setTimeout(setCopy, 180);
}

function buildDots(chapters, onSelect) {
  chapterDotsEl.innerHTML = '';
  chapters.forEach((chapter, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chapter-dot';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-label', chapter.label || `Photo ${idx + 1}`);
    btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
    btn.addEventListener('click', () => onSelect(idx, true));
    chapterDotsEl.appendChild(btn);
  });
}

function bindSwipeToSwap(targetEl, onNext, onPrev) {
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let multiTouch = false;

  targetEl.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) {
        multiTouch = true;
        return;
      }
      multiTouch = false;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = performance.now();
    },
    { passive: true }
  );

  targetEl.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) {
        multiTouch = true;
      }
    },
    { passive: true }
  );

  targetEl.addEventListener(
    'touchend',
    (e) => {
      if (multiTouch || !e.changedTouches.length) return;
      const elapsed = performance.now() - startTime;
      if (elapsed > 450) return;

      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        if (dx < 0) {
          onNext();
        } else {
          onPrev();
        }
      }
    },
    { passive: true }
  );
}

function showWishNotFound() {
  introOverlay.classList.add('is-hidden');
  introOverlay.setAttribute('aria-hidden', 'true');
  balloonBarEl.hidden = true;
  popperLeftEl.hidden = true;
  popperRightEl.hidden = true;
  chapterPanelEl.hidden = true;
  personalNoteEl.hidden = true;

  eyebrowEl.textContent = '404';
  eyebrowEl.hidden = false;
  headlineEl.textContent = 'Wish Not Found';
  document.title = 'Wish Not Found';
  wishesEl.textContent = 'This birthday link does not exist or may have been moved.';
  wishesEl.hidden = false;
  showStatus('Double-check the link you received.');
  revealMessage();
}

async function resolveActiveConfig(route) {
  if (route.isRoot) {
    return resolveRootClientConfig(baseConfig, manifest);
  }

  let remoteDoc = null;
  try {
    remoteDoc = await fetchConfigDoc(route.id);
  } catch (err) {
    console.warn('Using default config fallback:', err && err.message ? err.message : err);
  }

  if (!remoteDoc && !isKnownDefaultId(route.id, baseConfig, manifest)) {
    return null;
  }

  return {
    cfg: mergeConfigWithDefaults(remoteDoc, route.id, baseConfig, manifest),
    source: remoteDoc ? 'firestore' : 'default',
  };
}

async function init() {
  const route = parseRoute(window.location.pathname, window.location.search, baseConfig);
  if (!route.isValidId) {
    showWishNotFound();
    return;
  }

  const id = route.id;
  const resolved = await resolveActiveConfig(route);
  if (!resolved || !resolved.cfg) {
    showWishNotFound();
    return;
  }
  const { cfg, source } = resolved;

  applyPersonCopy(cfg);

  const celebrationCfg = cfg.celebration || {};
  const celebration = new CelebrationController({
    balloonBar: balloonBarEl,
    confettiCanvas: confettiCanvasEl,
    popperLeft: popperLeftEl,
    popperRight: popperRightEl,
    reducedMotion: prefersReducedMotion,
    balloonsEnabled: celebrationCfg.balloonsEnabled !== false,
    confettiEnabled: celebrationCfg.confettiOnPhotoChange !== false,
  });

  const hearts = new HeartsOverlayController({
    canvas: heartsCanvasEl,
    container: portraitWrap,
    enabled: celebrationCfg.heartsEnabled !== false,
    reducedMotion: prefersReducedMotion,
    count: 16,
  });

  const pandas = new DancingPandasController({
    canvas: pandaCanvasEl,
    anchorElement: canvas,
    config: cfg.pandas || {},
    spriteManifest,
    reducedMotion: prefersReducedMotion,
  });

  let player = null;
  let syncBookMusicUI = () => {};
  let onSongTrackChanged = () => {
    celebration.popPartyPoppers();
  };
  const musicCfg = cfg.music || {};
  const resolvedMusic = resolveMusicTracks(musicManifest, musicCfg.category || 'friend');
  if (musicCfg.enabled !== false && resolvedMusic.tracks.length > 0) {
    musicBarEl.hidden = false;
    player = new MusicPlayer({
      tracks: resolvedMusic.tracks,
      enabled: true,
      startTrackIndex: musicCfg.startTrackIndex || 0,
      clipDurationSec: musicCfg.clipDurationSec ?? 10,
      onTrackChange: () => onSongTrackChanged(),
      onChange: (state) => {
        btnMusicToggle.setAttribute('aria-pressed', String(state.isPlaying));
        btnMusicToggle.textContent = state.isPlaying ? '♪ Pause' : '♪ Play';
        musicTitleEl.textContent = state.track
          ? `${String(state.index + 1).padStart(2, '0')} · ${state.track.title}`
          : '';
        if (typeof syncBookMusicUI === 'function') {
          syncBookMusicUI(state);
        }
      },
    });
    btnMusicToggle.addEventListener('click', () => player.toggle());
    btnMusicNext.addEventListener('click', () => player.next(true));
  }

  const { username, chapters } = resolveChaptersForConfig(cfg, manifest);
  if (!chapters.length) {
    introOverlay.classList.add('is-hidden');
    showStatus(
      username
        ? `No photos found for "${username}". Configure photos or visit /configs/${id}.`
        : 'Add at least one photo in config.js or Firestore.'
    );
    chapterPanelEl.hidden = true;
    revealMessage();
    return;
  }

  const cloth = new ClothMeshController({
    canvas,
    config: cfg.cloth || {},
    reducedMotion: prefersReducedMotion,
  });

  if (!cloth.isActive()) {
    canvas.style.cursor = 'default';
  }

  const renderer = new window.AsciiPortraitRenderer(
    canvas,
    cfg,
    cloth.isActive()
      ? {
          useOffscreenSurface: true,
          onResize: (w, h, dpr) => cloth.syncSize(w, h, dpr),
          onFrame: (surface) => cloth.updateSourceTexture(surface),
        }
      : {}
  );

  if (cloth.isActive()) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cloth.syncSize(renderer.cssWidth, renderer.cssHeight, dpr);
  }

  const memoryBookCfg = cfg.memoryBook || {};
  const memoryBookEnabled = memoryBookCfg.enabled !== false && chapters.length > 0;
  const bookMusicMode = memoryBookCfg.musicMode === 'best_song' ? 'best_song' : 'playlist';
  const viewedSlides = new Set([0]);
  let bookAutoTriggered = false;
  let singleSlideBookTimer = null;
  let memoryBook = null;

  syncBookMusicUI = (state) => {
    if (!memoryBook || !memoryBook.isOpen || !state) return;
    const prefix =
      bookMusicMode === 'best_song'
        ? 'Best Song: '
        : `${String(state.index + 1).padStart(2, '0')} · `;
    memoryBook.setMusicState({
      text: state.track ? `${prefix}${state.track.title}` : '',
      isPlaying: state.isPlaying,
      showNext: bookMusicMode === 'playlist' && state.total > 1,
    });
  };

  async function openMemoryBookFinale() {
    if (!memoryBook || memoryBook.isOpen) return;
    bookAutoTriggered = true;
    if (singleSlideBookTimer !== null) {
      window.clearTimeout(singleSlideBookTimer);
      singleSlideBookTimer = null;
    }
    stopAutoPlay();
    memoryBook.open();

    if (cfg.pandas && cfg.pandas.enabled !== false) {
      pandaCanvasEl.classList.add('is-above-book');
      pandas
        .switchMode({
          spritePreset: 'purple_butterfly',
          anchorElement: memoryBook.getBookStageElement(),
          roamArea: 'portrait',
        })
        .catch(() => {});
    }

    if (player && resolvedMusic.tracks.length > 0) {
      const len = resolvedMusic.tracks.length;
      const startIdx = ((Number(memoryBookCfg.bestSongTrackIndex) || 0) % len + len) % len;
      const loopSingle = bookMusicMode === 'best_song';
      player.playTrackAt(startIdx, { fullSong: true, loop: loopSingle }).catch(() => {});
    }
  }

  if (memoryBookEnabled && memoryBookOverlayEl) {
    if (btnOpenBook) {
      btnOpenBook.hidden = false;
      btnOpenBook.addEventListener('click', () => openMemoryBookFinale());
    }

    memoryBook = new MemoryBookController({
      overlayEl: memoryBookOverlayEl,
      chapters,
      config: cfg,
      spriteManifest,
      reducedMotion: prefersReducedMotion,
      onMusicToggle: () => player && player.toggle(),
      onMusicNext: () => player && player.next(true),
      resolveImageUrl: async (ch) => {
        const img = await loadChapterImage(ch, id);
        return img.src;
      },
      onClose: () => {
        pandaCanvasEl.classList.remove('is-above-book');
        if (cfg.pandas && cfg.pandas.enabled !== false) {
          pandas
            .switchMode({
              spritePreset: cfg.pandas.spritePreset || 'both',
              anchorElement: canvas,
              roamArea: cfg.pandas.roamArea || 'viewport',
            })
            .catch(() => {});
        }
        if (player) {
          player.restoreClipPlayback();
        }
        if (hasMultiple && (!cfg.slideshow || cfg.slideshow.startAutoPlay !== false)) {
          startAutoPlay();
        }
      },
    });
  }

  const hasMultiple = chapters.length > 1;
  chapterNavEl.hidden = !hasMultiple;

  async function goToChapter(nextIdx, userInitiated) {
    const wrapped = ((nextIdx % chapters.length) + chapters.length) % chapters.length;
    const currentKey = getChapterCacheKey(chapters[wrapped]);
    if (wrapped === activeIndex && imageCache.has(currentKey)) {
      return;
    }

    if (userInitiated && isAutoPlaying) {
      startAutoPlay();
    }

    const chapter = chapters[wrapped];
    try {
      const img = await loadChapterImage(chapter, id);
      hideStatus();
      activeIndex = wrapped;
      viewedSlides.add(wrapped);
      applyAmbientPalette(chapter, cfg);
      updateChapterUI(chapter, false);
      renderer.transitionTo(
        chapter.id || chapter.uploadId || chapter.src,
        img,
        chapter.gradientStops,
        prefersReducedMotion
      );
      celebration.celebrateChapterChange(chapter.gradientStops);
      hearts.applyPalette(chapter.gradientStops);
    } catch {
      showStatus(`Could not load photo: ${chapter.label || chapter.src}`);
    }
  }

  onSongTrackChanged = () => {
    if (memoryBook && memoryBook.isOpen) return;
    if (!hasMultiple) {
      celebration.popPartyPoppers();
    } else if (!isAutoPlaying) {
      goToChapter(activeIndex + 1, false);
    }
  };

  function startAutoPlay() {
    if (!hasMultiple || prefersReducedMotion) return;
    stopAutoPlay();
    isAutoPlaying = true;
    btnAuto.setAttribute('aria-pressed', 'true');
    const interval = normalizeSlideChangeMs(cfg.slideshow && cfg.slideshow.autoPlayMs);
    autoTimer = window.setInterval(() => {
      if (
        memoryBook &&
        memoryBookEnabled &&
        !bookAutoTriggered &&
        viewedSlides.size >= chapters.length
      ) {
        openMemoryBookFinale();
        return;
      }
      goToChapter(activeIndex + 1, false);
    }, interval);
  }

  function stopAutoPlay() {
    isAutoPlaying = false;
    btnAuto.setAttribute('aria-pressed', 'false');
    if (autoTimer !== null) {
      window.clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  if (hasMultiple) {
    if (mobileSwipeHintEl) {
      mobileSwipeHintEl.hidden = false;
    }
    buildDots(chapters, goToChapter);
    btnPrev.addEventListener('click', () => goToChapter(activeIndex - 1, true));
    btnNext.addEventListener('click', () => goToChapter(activeIndex + 1, true));
    btnAuto.addEventListener('click', () => {
      if (isAutoPlaying) {
        stopAutoPlay();
      } else {
        startAutoPlay();
      }
    });

    canvas.addEventListener('dblclick', () => goToChapter(activeIndex + 1, true));
    bindSwipeToSwap(
      stageEl,
      () => {
        if (mobileSwipeHintEl) mobileSwipeHintEl.classList.add('is-swiped');
        goToChapter(activeIndex + 1, true);
      },
      () => {
        if (mobileSwipeHintEl) mobileSwipeHintEl.classList.add('is-swiped');
        goToChapter(activeIndex - 1, true);
      }
    );

    window.addEventListener('keydown', (event) => {
      if (!introOverlay.classList.contains('is-hidden')) return;
      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (memoryBook && memoryBook.isOpen) {
        if (event.key === 'ArrowRight') memoryBook.goToPage(memoryBook.activeIndex + 1, true);
        else if (event.key === 'ArrowLeft') memoryBook.goToPage(memoryBook.activeIndex - 1, true);
        else if (event.key === 'Escape') memoryBook.close();
        return;
      }
      if (event.key === 'ArrowRight') {
        goToChapter(activeIndex + 1, true);
      } else if (event.key === 'ArrowLeft') {
        goToChapter(activeIndex - 1, true);
      }
    });
  }

  const firstChapter = chapters[0];
  applyAmbientPalette(firstChapter, cfg);
  celebration.applyBalloonPalette(firstChapter.gradientStops);
  hearts.applyPalette(firstChapter.gradientStops);
  updateChapterUI(firstChapter, true);

  let firstImg = null;
  try {
    firstImg = await loadChapterImage(firstChapter, id);
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {});
    }
  } catch (error) {
    introOverlay.classList.add('is-hidden');
    const isSecurityError = error && error.name === 'SecurityError';
    showStatus(
      isSecurityError
        ? 'Open this page through a local HTTP server so the browser can sample photo pixels.'
        : `Could not load ${firstChapter.label || firstChapter.src}.`
    );
    revealMessage();
    return;
  }

  if (typeof cfg.ascii.glowAlpha === 'number' && cfg.ascii.glowAlpha > 0) {
    canvas.style.filter = `drop-shadow(0 0 18px rgba(255, 195, 185, ${cfg.ascii.glowAlpha}))`;
  }

  if (hasMultiple) {
    chapters.slice(1).forEach((ch) => {
      loadChapterImage(ch, id).catch(() => {});
    });
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      renderer.handleResize();
    }, 140);
  });

  let surpriseOpened = false;
  const openSurprise = () => {
    if (surpriseOpened) return;
    surpriseOpened = true;

    introOverlay.classList.add('is-hidden');
    introOverlay.setAttribute('aria-hidden', 'true');

    if (player) {
      player.play().catch(() => {});
    }

    pandas.start();
    hearts.start();
    portraitWrap.classList.add('is-ready');

    renderer.setInitialImage(
      firstChapter.id || firstChapter.uploadId || firstChapter.src,
      firstImg,
      firstChapter.gradientStops,
      prefersReducedMotion
    );

    const msgDelay = prefersReducedMotion ? 0 : cfg.animation.messageDelayMs;
    window.setTimeout(revealMessage, msgDelay);

    if (hasMultiple && (!cfg.slideshow || cfg.slideshow.startAutoPlay !== false)) {
      startAutoPlay();
    } else if (!hasMultiple && memoryBook && memoryBookEnabled && !bookAutoTriggered) {
      const waitMs = Math.max(
        normalizeSlideChangeMs(cfg.slideshow && cfg.slideshow.autoPlayMs),
        ((cfg.photoReveal && cfg.photoReveal.delayMs) || 2000) + 2500
      );
      singleSlideBookTimer = window.setTimeout(() => {
        openMemoryBookFinale();
      }, waitMs);
    }
  };

  btnOpenSurprise.addEventListener('click', openSurprise);
  window.addEventListener('keydown', (event) => {
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!surpriseOpened && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openSurprise();
    }
  });

  if (route.isRoot) {
    initClientStudio({
      activeConfig: cfg,
      source,
      baseConfig,
      manifest,
      musicManifest,
      onBeforeOpenFromIntro: openSurprise,
    });

    window.addEventListener('hashchange', () => {
      if (window.location.hash.includes('c=')) {
        window.location.reload();
      }
    });

    try {
      if (window.sessionStorage.getItem(CLIENT_AUTO_OPEN_KEY) === '1') {
        window.sessionStorage.removeItem(CLIENT_AUTO_OPEN_KEY);
        openSurprise();
      }
    } catch {
      // Ignore storage errors
    }
  }
}

init();
