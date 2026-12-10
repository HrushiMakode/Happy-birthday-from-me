import {
  DEFAULT_PALETTES,
  decodeShareConfig,
  encodeShareConfig,
  formatTrackTitle,
  getMusicCategories,
  mergeClientDraftConfig,
  normalizeBookPageMs,
  normalizeFairyCount,
  normalizeFairySpeed,
  normalizeLetterHandSize,
  normalizeLetterStyle,
  normalizePuzzlePieces,
  normalizeSlideChangeMs,
  resolveChaptersForConfig,
  resolveMusicTracks,
} from '../shared/config-utils.js';

export const CLIENT_DRAFT_STORAGE_KEY = 'birthday_client_try_v1';
export const CLIENT_AUTO_OPEN_KEY = 'birthday_client_auto_open';

export function readClientDraft() {
  try {
    const raw = window.localStorage.getItem(CLIENT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function resolveRootClientConfig(baseConfig, manifest) {
  const hashShare = decodeShareConfig(window.location.hash);
  if (hashShare) {
    return {
      cfg: mergeClientDraftConfig(hashShare, baseConfig, manifest),
      source: 'share',
    };
  }

  const localDraft = readClientDraft();
  if (localDraft) {
    return {
      cfg: mergeClientDraftConfig(localDraft, baseConfig, manifest),
      source: 'local',
    };
  }

  return {
    cfg: mergeClientDraftConfig(null, baseConfig, manifest),
    source: 'showcase',
  };
}

function compressClientImage(file, maxDim = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error(`Unable to read ${file.name}`));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function initClientStudio({
  activeConfig,
  source,
  baseConfig,
  manifest,
  musicManifest,
  onBeforeOpenFromIntro,
}) {
  const btnIntroTry = document.getElementById('btn-intro-try');
  const tryCtaBar = document.getElementById('try-cta-bar');
  const btnOpenTry = document.getElementById('btn-open-try');
  const tryModeBadge = document.getElementById('try-mode-badge');
  const drawer = document.getElementById('try-drawer');
  const btnCloseTry = document.getElementById('btn-close-try');
  const form = document.getElementById('try-form');

  const nameInput = document.getElementById('try-name');
  const headlineInput = document.getElementById('try-headline');
  const eyebrowInput = document.getElementById('try-eyebrow');
  const wishesInput = document.getElementById('try-wishes');
  const personalInput = document.getElementById('try-personal');
  const fromInput = document.getElementById('try-from');
  const letterStyleSelect = document.getElementById('try-letter-style');
  const letterHandSizeInput = document.getElementById('try-letter-hand-size');

  const photoCountEl = document.getElementById('try-photo-count');
  const btnTryUpload = document.getElementById('btn-try-upload');
  const btnTryStarter = document.getElementById('btn-try-starter');
  const fileInput = document.getElementById('try-file-input');
  const thumbsEl = document.getElementById('try-photo-thumbs');

  const slideMsInput = document.getElementById('try-slide-ms');
  const revealMsInput = document.getElementById('try-reveal-ms');
  const spritePresetSelect = document.getElementById('try-sprite-preset');
  const spriteRoamSelect = document.getElementById('try-sprite-roam');
  const musicCategorySelect = document.getElementById('try-music-category');
  const musicTrackSelect = document.getElementById('try-music-track');
  const musicClipInput = document.getElementById('try-music-clip');
  const bookMusicModeSelect = document.getElementById('try-book-music-mode');
  const bestSongSelect = document.getElementById('try-best-song');
  const bookTitleInput = document.getElementById('try-book-title');
  const bookFairyCountInput = document.getElementById('try-book-fairy-count');
  const bookPuzzleSelect = document.getElementById('try-book-puzzle');
  const bookFairySpeedInput = document.getElementById('try-book-fairy-speed');
  const bookPageMsInput = document.getElementById('try-book-page-ms');
  const bookGlitterInput = document.getElementById('try-book-glitter');

  const optAutoplay = document.getElementById('try-opt-autoplay');
  const optLetterAnim = document.getElementById('try-opt-letter-anim');
  const optBook = document.getElementById('try-opt-book');
  const optBookAutoplay = document.getElementById('try-opt-book-autoplay');
  const optFairy = document.getElementById('try-opt-fairy');
  const optMusic = document.getElementById('try-opt-music');
  const optBalloons = document.getElementById('try-opt-balloons');
  const optConfetti = document.getElementById('try-opt-confetti');
  const optHearts = document.getElementById('try-opt-hearts');
  const optPandas = document.getElementById('try-opt-pandas');
  const optCloth = document.getElementById('try-opt-cloth');

  const statusEl = document.getElementById('try-status');
  const btnShare = document.getElementById('btn-try-share');
  const btnReset = document.getElementById('btn-try-reset');

  if (!drawer || !form) return;

  btnIntroTry.hidden = false;
  tryCtaBar.hidden = false;
  if (source === 'local') {
    tryModeBadge.textContent = 'Local Custom Draft';
    tryModeBadge.hidden = false;
  } else if (source === 'share') {
    tryModeBadge.textContent = 'Shared Custom Wish';
    tryModeBadge.hidden = false;
  }

  let workingPhotos = resolveChaptersForConfig(activeConfig, manifest).chapters.map((ch, idx) => ({
    id: ch.id || `local-${idx + 1}`,
    src: ch.src,
    label: ch.label || '',
    caption: ch.caption || '',
    gradientStops: ch.gradientStops || DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length],
  }));

  function showStudioStatus(msg) {
    statusEl.textContent = msg;
    statusEl.hidden = false;
  }

  function populateMusicCategories(selectedCategory) {
    musicCategorySelect.innerHTML = '';
    const categories = getMusicCategories(musicManifest);
    const options = [...categories, 'all'];
    const cleanSelected = String(selectedCategory || 'friend').toLowerCase();

    options.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      if (cat === 'all') {
        const allLen = Array.isArray(musicManifest && musicManifest.all)
          ? musicManifest.all.length
          : 0;
        opt.textContent = `All Categories (${allLen})`;
      } else {
        const list =
          (musicManifest && musicManifest.categories && musicManifest.categories[cat]) || [];
        const label = cat.charAt(0).toUpperCase() + cat.slice(1);
        opt.textContent = list.length ? `${label} (${list.length})` : `${label} (empty -> friend)`;
      }
      if (cat.toLowerCase() === cleanSelected) {
        opt.selected = true;
      }
      musicCategorySelect.appendChild(opt);
    });
  }

  function populateTracks(category, selectedIdx = 0, selectedBestIdx = 0) {
    const targets = [
      { el: musicTrackSelect, idx: selectedIdx },
      { el: bestSongSelect, idx: selectedBestIdx },
    ];
    const { tracks, usedFallback } = resolveMusicTracks(musicManifest, category);

    targets.forEach(({ el, idx: chosen }) => {
      if (!el) return;
      el.innerHTML = '';
      if (!tracks.length) {
        const opt = document.createElement('option');
        opt.value = '0';
        opt.textContent = 'No tracks found';
        el.appendChild(opt);
        return;
      }
      tracks.forEach((fileName, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        const prefix = usedFallback ? 'Fallback · ' : '';
        opt.textContent = `${prefix}${String(idx + 1).padStart(2, '0')} · ${formatTrackTitle(
          fileName
        )}`;
        el.appendChild(opt);
      });
      const safeIdx = Math.min(Math.max(0, Number(chosen) || 0), tracks.length - 1);
      el.value = String(safeIdx);
    });
  }

  function renderThumbs() {
    thumbsEl.innerHTML = '';
    photoCountEl.textContent = String(workingPhotos.length);
    workingPhotos.forEach((photo, idx) => {
      const item = document.createElement('div');
      item.className = 'try-thumb-item';
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.label || `Photo ${idx + 1}`;
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'try-thumb-remove';
      removeBtn.textContent = '×';
      removeBtn.title = 'Remove photo';
      removeBtn.addEventListener('click', () => {
        workingPhotos.splice(idx, 1);
        renderThumbs();
      });
      item.append(img, removeBtn);
      thumbsEl.appendChild(item);
    });
  }

  function hydrateForm() {
    const person = activeConfig.person || {};
    const slideshow = activeConfig.slideshow || {};
    const reveal = activeConfig.photoReveal || {};
    const music = activeConfig.music || {};
    const celebration = activeConfig.celebration || {};
    const pandas = activeConfig.pandas || {};
    const cloth = activeConfig.cloth || {};
    const memoryBook = activeConfig.memoryBook || {};

    const isShowcase = source === 'showcase';
    nameInput.value = person.name || '';
    headlineInput.value = isShowcase ? 'Happy Birthday' : person.headline || 'Happy Birthday';
    eyebrowInput.value = isShowcase ? 'A Little Surprise For You' : person.eyebrow || '';
    wishesInput.value = isShowcase
      ? 'May this year bring you calm mornings, loud laughter, and everything your heart hopes for.'
      : person.wishes || '';
    personalInput.value = isShowcase
      ? 'Thank you for every memory we have shared. Click or drag the portrait to play with the moment.'
      : person.personalMessage || '';
    fromInput.value = isShowcase ? '— With love' : person.from || '';
    if (letterStyleSelect) {
      letterStyleSelect.value = normalizeLetterStyle(person.letterStyle);
    }
    if (letterHandSizeInput) {
      letterHandSizeInput.value = normalizeLetterHandSize(person.letterHandSize);
    }

    if (slideMsInput) {
      slideMsInput.value = normalizeSlideChangeMs(slideshow.autoPlayMs);
    }
    revealMsInput.value = Number.isFinite(Number(reveal.delayMs)) ? Number(reveal.delayMs) : 2000;
    spritePresetSelect.value = pandas.spritePreset || 'both';
    spriteRoamSelect.value = pandas.roamArea === 'portrait' ? 'portrait' : 'viewport';
    const activeCat = music.category || 'friend';
    populateMusicCategories(activeCat);
    populateTracks(activeCat, music.startTrackIndex || 0, memoryBook.bestSongTrackIndex || 0);
    if (bookTitleInput) {
      bookTitleInput.value = memoryBook.coverTitle || 'A Little Book of Memories';
    }
    if (bookMusicModeSelect) {
      bookMusicModeSelect.value = memoryBook.musicMode === 'best_song' ? 'best_song' : 'playlist';
    }
    if (bookFairyCountInput) {
      bookFairyCountInput.value = normalizeFairyCount(memoryBook.fairyCount);
    }
    if (bookPuzzleSelect) {
      bookPuzzleSelect.value = String(normalizePuzzlePieces(memoryBook.puzzlePieces));
    }
    if (bookFairySpeedInput) {
      bookFairySpeedInput.value = normalizeFairySpeed(memoryBook.fairySpeed);
    }
    if (bookPageMsInput) {
      bookPageMsInput.value = normalizeBookPageMs(memoryBook.pageDurationMs);
    }
    if (bookGlitterInput) {
      bookGlitterInput.value = Number.isFinite(Number(memoryBook.glitterParticles))
        ? Number(memoryBook.glitterParticles)
        : 1800;
    }
    musicClipInput.value = Number.isFinite(Number(music.clipDurationSec))
      ? Number(music.clipDurationSec)
      : 10;

    optAutoplay.checked = slideshow.startAutoPlay !== false;
    if (optLetterAnim) optLetterAnim.checked = person.letterAnimation !== false;
    if (optBook) optBook.checked = memoryBook.enabled !== false;
    if (optBookAutoplay) optBookAutoplay.checked = memoryBook.autoPlayPages !== false;
    if (optFairy) optFairy.checked = memoryBook.fairyEnabled !== false;
    optMusic.checked = music.enabled !== false;
    optBalloons.checked = celebration.balloonsEnabled !== false;
    optConfetti.checked = celebration.confettiOnPhotoChange !== false;
    optHearts.checked = celebration.heartsEnabled !== false;
    optPandas.checked = pandas.enabled !== false;
    optCloth.checked = cloth.enabled !== false;

    renderThumbs();
  }

  function buildDraftFromForm() {
    const starter = mergeClientDraftConfig(null, baseConfig, manifest);
    return {
      person: {
        name: nameInput.value.trim(),
        headline: headlineInput.value.trim() || 'Happy Birthday',
        eyebrow: eyebrowInput.value.trim(),
        wishes: wishesInput.value.trim(),
        personalMessage: personalInput.value.trim(),
        from: fromInput.value.trim(),
        letterStyle: letterStyleSelect ? normalizeLetterStyle(letterStyleSelect.value) : 'parchment',
        letterHandSize: normalizeLetterHandSize(
          letterHandSizeInput ? letterHandSizeInput.value : 104
        ),
        letterAnimation: optLetterAnim ? optLetterAnim.checked : true,
        username: (starter.person && starter.person.username) || '',
      },
      photos: workingPhotos,
      slideshow: {
        startAutoPlay: optAutoplay.checked,
        autoPlayMs: normalizeSlideChangeMs(slideMsInput ? slideMsInput.value : 5000),
      },
      photoReveal: {
        enabled: true,
        delayMs: Math.min(30000, Math.max(0, Number(revealMsInput.value) || 0)),
      },
      music: {
        enabled: optMusic.checked,
        category: musicCategorySelect.value || 'friend',
        startTrackIndex: Number(musicTrackSelect.value) || 0,
        clipDurationSec: Math.min(600, Math.max(0, Number(musicClipInput.value) || 0)),
      },
      celebration: {
        balloonsEnabled: optBalloons.checked,
        confettiOnPhotoChange: optConfetti.checked,
        heartsEnabled: optHearts.checked,
      },
      pandas: {
        enabled: optPandas.checked,
        spritePreset: spritePresetSelect.value || 'both',
        roamArea: spriteRoamSelect.value === 'portrait' ? 'portrait' : 'viewport',
      },
      cloth: {
        enabled: optCloth.checked,
      },
      memoryBook: {
        enabled: optBook ? optBook.checked : true,
        autoPlayPages: optBookAutoplay ? optBookAutoplay.checked : true,
        pageDurationMs: normalizeBookPageMs(bookPageMsInput ? bookPageMsInput.value : 4500),
        musicMode:
          bookMusicModeSelect && bookMusicModeSelect.value === 'best_song'
            ? 'best_song'
            : 'playlist',
        fairyEnabled: optFairy ? optFairy.checked : true,
        fairyCount: bookFairyCountInput ? normalizeFairyCount(bookFairyCountInput.value) : 4,
        puzzlePieces: bookPuzzleSelect ? normalizePuzzlePieces(bookPuzzleSelect.value) : 0,
        fairySpeed: bookFairySpeedInput ? normalizeFairySpeed(bookFairySpeedInput.value) : 1,
        glitterParticles: bookGlitterInput
          ? Math.min(
              5000,
              Math.max(
                0,
                Number.isFinite(Number(bookGlitterInput.value))
                  ? Math.round(Number(bookGlitterInput.value))
                  : 1800
              )
            )
          : 1800,
        bestSongTrackIndex: bestSongSelect ? Number(bestSongSelect.value) || 0 : 0,
        coverTitle:
          (bookTitleInput && bookTitleInput.value.trim()) || 'A Little Book of Memories',
      },
    };
  }

  function openDrawer() {
    drawer.hidden = false;
  }

  function closeDrawer() {
    drawer.hidden = true;
  }

  hydrateForm();

  btnIntroTry.addEventListener('click', () => {
    if (onBeforeOpenFromIntro) onBeforeOpenFromIntro();
    openDrawer();
  });

  btnOpenTry.addEventListener('click', openDrawer);
  btnCloseTry.addEventListener('click', closeDrawer);
  musicCategorySelect.addEventListener('change', () => {
    populateTracks(musicCategorySelect.value, 0, 0);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) {
      closeDrawer();
    }
  });

  btnTryUpload.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (event) => {
    const files = Array.from(event.target.files || []).filter((f) => f.type.startsWith('image/'));
    fileInput.value = '';
    if (!files.length) return;

    btnTryUpload.disabled = true;
    try {
      const hadOnlyStarter =
        workingPhotos.length > 0 && workingPhotos.every((p) => !String(p.src).startsWith('data:'));
      if (hadOnlyStarter) {
        workingPhotos = [];
      }
      for (const file of files.slice(0, 8)) {
        const dataUrl = await compressClientImage(file);
        const idx = workingPhotos.length;
        workingPhotos.push({
          id: `local-${Date.now()}-${idx}`,
          src: dataUrl,
          label: `${String(idx + 1).padStart(2, '0')}`,
          caption: '',
          gradientStops: [...DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length]],
        });
      }
      renderThumbs();
      showStudioStatus('Photos added! Click "Apply & Preview" to see them in ASCII.');
    } catch (err) {
      showStudioStatus(err.message || 'Could not process image.');
    } finally {
      btnTryUpload.disabled = false;
    }
  });

  btnTryStarter.addEventListener('click', () => {
    const starter = mergeClientDraftConfig(null, baseConfig, manifest);
    workingPhotos = resolveChaptersForConfig(starter, manifest).chapters.map((ch, idx) => ({
      id: ch.id,
      src: ch.src,
      label: ch.label || '',
      caption: ch.caption || '',
      gradientStops: ch.gradientStops || DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length],
    }));
    renderThumbs();
    showStudioStatus('Restored starter artwork photos.');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const draft = buildDraftFromForm();
    try {
      window.localStorage.setItem(CLIENT_DRAFT_STORAGE_KEY, JSON.stringify(draft));
      window.sessionStorage.setItem(CLIENT_AUTO_OPEN_KEY, '1');
      if (window.location.hash) {
        window.history.replaceState(null, '', '/');
      }
      window.location.reload();
    } catch {
      showStudioStatus(
        'Browser storage limit reached — remove a few uploaded photos or use smaller images.'
      );
    }
  });

  btnShare.addEventListener('click', async () => {
    const draft = buildDraftFromForm();
    const token = encodeShareConfig(draft);
    const shareUrl = `${window.location.origin}/#c=${token}`;
    const hasLocalUploads = draft.photos.some((p) => String(p.src || '').startsWith('data:'));

    try {
      await navigator.clipboard.writeText(shareUrl);
      showStudioStatus(
        hasLocalUploads
          ? 'Share link copied! Text & settings are in the URL; local device photos stay in your browser.'
          : 'Share link copied! Anyone with this link will see your customized wish.'
      );
    } catch {
      showStudioStatus(`Copy this link: ${shareUrl}`);
    }
  });

  btnReset.addEventListener('click', () => {
    try {
      window.localStorage.removeItem(CLIENT_DRAFT_STORAGE_KEY);
      window.sessionStorage.setItem(CLIENT_AUTO_OPEN_KEY, '1');
    } catch {
      // Ignore storage failures
    }
    window.location.href = '/';
  });
}
