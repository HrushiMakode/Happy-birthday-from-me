import {
  AUTHORIZED_EDITOR_EMAILS,
  DEFAULT_PALETTES,
  buildDefaultConfigForId,
  extractEditableConfig,
  formatTrackTitle,
  generateShortId,
  getDefaultConfigId,
  getMusicCategories,
  isAuthorizedEditorEmail,
  isValidConfigId,
  mergeConfigWithDefaults,
  normalizeBeatSensitivity,
  normalizeBookPageMs,
  normalizeFairyCount,
  normalizeFairySpeed,
  normalizeLetterHandSize,
  normalizeLetterStyle,
  normalizePhotoSrc,
  normalizePuzzlePieces,
  normalizeSlideChangeMs,
  normalizeStopsToHex,
  normalizeStopsToRgb,
  parseRoute,
  resolveChaptersForConfig,
  resolveMusicTracks,
  validateEditableConfigJson,
} from '../src/shared/config-utils.js';
import {
  deleteConfigWithUploads,
  deleteUploadedPhoto,
  fetchConfigDoc,
  fetchUploadedPhoto,
  getCurrentUser,
  listAllConfigDocs,
  observeAuth,
  renameConfigDoc,
  saveConfigDoc,
  saveUploadedPhoto,
  signInWithGoogle,
  signOutUser,
} from '../src/shared/firebase-client.js';

const baseConfig = window.BIRTHDAY_CONFIG || {};
const manifest = window.PHOTO_MANIFEST || {};
const musicManifest = window.MUSIC_MANIFEST || { categories: {}, all: [] };
const route = parseRoute(window.location.pathname, window.location.search, baseConfig);

const authGate = document.getElementById('auth-gate');
const authGateMsg = document.getElementById('auth-gate-msg');
const btnGateSignin = document.getElementById('btn-gate-signin');
const studioShell = document.getElementById('studio-shell');

const routeEyebrow = document.getElementById('route-eyebrow');
const pageTitle = document.getElementById('page-title');
const authUserBadge = document.getElementById('auth-user');
const btnSignout = document.getElementById('btn-signout');
const btnBackList = document.getElementById('btn-back-list');
const dbBadge = document.getElementById('db-badge');
const previewLink = document.getElementById('preview-link');
const btnReset = document.getElementById('btn-reset');
const btnDeleteEdit = document.getElementById('btn-delete-edit');
const btnSave = document.getElementById('btn-save');
const toastEl = document.getElementById('toast');

// List mode elements
const configsListView = document.getElementById('configs-list-view');
const createConfigForm = document.getElementById('create-config-form');
const newConfigIdInput = document.getElementById('new-config-id');
const btnRegenId = document.getElementById('btn-regen-id');
const btnRefreshList = document.getElementById('btn-refresh-list');
const defaultShortcutsEl = document.getElementById('default-shortcuts');
const configsCountEl = document.getElementById('configs-count');
const configsGridEl = document.getElementById('configs-grid');

// Edit mode elements
const configsEditView = document.getElementById('configs-edit-view');
const btnModeForm = document.getElementById('btn-mode-form');
const btnModeJson = document.getElementById('btn-mode-json');
const configsFormPanel = document.getElementById('configs-form-panel');
const configsJsonPanel = document.getElementById('configs-json-panel');
const configJsonEditor = document.getElementById('config-json-editor');
const jsonStatusPill = document.getElementById('json-status-pill');
const jsonMetrics = document.getElementById('json-metrics');
const jsonErrorBox = document.getElementById('json-error-box');
const jsonPendingNote = document.getElementById('json-pending-note');
const btnJsonCopy = document.getElementById('btn-json-copy');
const btnJsonFormat = document.getElementById('btn-json-format');
const btnJsonImport = document.getElementById('btn-json-import');
const btnJsonDownload = document.getElementById('btn-json-download');
const jsonFileInput = document.getElementById('json-file-input');

const renameForm = document.getElementById('rename-form');
const renameIdInput = document.getElementById('rename-id-input');
const btnRenameId = document.getElementById('btn-rename-id');
const wishUrlPreview = document.getElementById('wish-url-preview');

const usernameSelect = document.getElementById('person-username');
const nameInput = document.getElementById('person-name');
const headlineInput = document.getElementById('person-headline');
const eyebrowInput = document.getElementById('person-eyebrow');
const wishesInput = document.getElementById('person-wishes');
const messageInput = document.getElementById('person-message');
const fromInput = document.getElementById('person-from');
const letterStyleSelect = document.getElementById('person-letter-style');
const letterHandSizeInput = document.getElementById('person-letter-hand-size');
const letterAnimToggle = document.getElementById('person-letter-animation');

const photosListEl = document.getElementById('photos-list');
const photoCountEl = document.getElementById('photo-count');
const photosSubtitleEl = document.getElementById('photos-subtitle');
const btnUploadPhotos = document.getElementById('btn-upload-photos');
const btnClearPhotos = document.getElementById('btn-clear-photos');
const fileUploadInput = document.getElementById('file-upload');
const fileSwapInput = document.getElementById('file-swap-upload');

const optMusicEnabled = document.getElementById('opt-music-enabled');
const optMusicCategory = document.getElementById('opt-music-category');
const optMusicStart = document.getElementById('opt-music-start');
const optMusicClip = document.getElementById('opt-music-clip');
const optBalloons = document.getElementById('opt-balloons');
const optConfetti = document.getElementById('opt-confetti');
const optBeatSync = document.getElementById('opt-beat-sync');
const optBeatSensitivity = document.getElementById('opt-beat-sensitivity');
const optHearts = document.getElementById('opt-hearts');
const optPandasEnabled = document.getElementById('opt-pandas-enabled');
const optPandasPreset = document.getElementById('opt-pandas-preset');
const optPandasRoam = document.getElementById('opt-pandas-roam');
const optPandasCount = document.getElementById('opt-pandas-count');
const optPandasFps = document.getElementById('opt-pandas-fps');
const optPandasSize = document.getElementById('opt-pandas-size');
const optPandasSpeed = document.getElementById('opt-pandas-speed');
const optClothEnabled = document.getElementById('opt-cloth-enabled');
const optClothStiffness = document.getElementById('opt-cloth-stiffness');

const optRevealEnabled = document.getElementById('opt-reveal-enabled');
const optAutoplay = document.getElementById('opt-autoplay');
const optRevealDelay = document.getElementById('opt-reveal-delay');
const optRevealFade = document.getElementById('opt-reveal-fade');
const optAutoplayMs = document.getElementById('opt-autoplay-ms');
const optMorphMs = document.getElementById('opt-morph-ms');
const optMorphSwirl = document.getElementById('opt-morph-swirl');
const optBrightness = document.getElementById('opt-brightness');
const optContrast = document.getElementById('opt-contrast');
const optTintStrength = document.getElementById('opt-tint-strength');
const optGlow = document.getElementById('opt-glow');
const optCharset = document.getElementById('opt-charset');

const optBookEnabled = document.getElementById('opt-book-enabled');
const optBookAutoplay = document.getElementById('opt-book-autoplay');
const optBookFairyEnabled = document.getElementById('opt-book-fairy-enabled');
const optBookMusicMode = document.getElementById('opt-book-music-mode');
const optBookBestSong = document.getElementById('opt-book-best-song');
const optBookFairyCount = document.getElementById('opt-book-fairy-count');
const optBookPuzzlePieces = document.getElementById('opt-book-puzzle-pieces');
const optBookFairySpeed = document.getElementById('opt-book-fairy-speed');
const optBookFairySize = document.getElementById('opt-book-fairy-size');
const optBookPageMs = document.getElementById('opt-book-page-ms');
const optBookGlitter = document.getElementById('opt-book-glitter');
const optBookCoverTitle = document.getElementById('opt-book-cover-title');
const optBookIntroQuote = document.getElementById('opt-book-intro-quote');
const optBookClosingTitle = document.getElementById('opt-book-closing-title');
const optBookClosingSubtitle = document.getElementById('opt-book-closing-subtitle');

let signedInUser = null;
let studioInitialized = false;
let currentEditId = route.id;
let existsInFirestore = false;
let stateConfig = null;
let activePhotos = [];
let swapTargetIndex = null;
let activeEditorMode = 'form';
let jsonValidationTimer = null;
let knownServerUploadIds = new Set();
let isDirty = false;
let toastTimer = null;
const uploadPreviewCache = new Map();

function markDirty(dirty = true) {
  isDirty = Boolean(dirty);
}

function showToast(message, isError = false) {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  toastEl.textContent = message;
  toastEl.title = 'Click to dismiss';
  toastEl.classList.toggle('is-error', isError);
  toastEl.hidden = false;
  if (!isError) {
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
      toastTimer = null;
    }, 5000);
  }
}

function readNumberInput(inputEl, fallback, min = -Infinity, max = Infinity) {
  if (!inputEl) return fallback;
  const raw = String(inputEl.value ?? '').trim();
  if (!raw) return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function formatUpdatedAt(ts) {
  if (!ts) return 'Not saved yet';
  const ms =
    typeof ts.toMillis === 'function'
      ? ts.toMillis()
      : typeof ts.seconds === 'number'
      ? ts.seconds * 1000
      : 0;
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleString();
}

function getBasename(src) {
  return src ? decodeURIComponent(src.split('/').pop()) : '';
}

function makeUploadId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `up_${Date.now().toString(36)}_${rand}`;
}

async function compressImageFile(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to read image ${file.name}`));
      el.src = objectUrl;
    });

    const attempts = [
      { maxDim: 1080, quality: 0.78 },
      { maxDim: 840, quality: 0.68 },
      { maxDim: 680, quality: 0.6 },
    ];

    for (const { maxDim, quality } of attempts) {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 650000) {
        return dataUrl;
      }
    }

    throw new Error(`${file.name} is still too large after compression.`);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/* ============================================================================
 * LIST DASHBOARD: /configs
 * ============================================================================ */

function renderDefaultShortcuts() {
  defaultShortcutsEl.innerHTML = '';
  const ids = Array.from(
    new Set([getDefaultConfigId(baseConfig), ...Object.keys(manifest)])
  );
  ids.forEach((id) => {
    const link = document.createElement('a');
    link.className = 'btn btn--ghost btn--sm';
    link.href = `/configs/${encodeURIComponent(id)}`;
    link.textContent = `/configs/${id}`;
    defaultShortcutsEl.appendChild(link);
  });
}

async function loadConfigsDashboard() {
  configsGridEl.innerHTML = '<p class="card-sub">Loading configs from Firestore...</p>';
  try {
    const items = await listAllConfigDocs();
    configsCountEl.textContent = `${items.length} config${items.length === 1 ? '' : 's'}`;
    configsGridEl.innerHTML = '';

    if (!items.length) {
      configsGridEl.innerHTML =
        '<p class="card-sub">No configs saved in Firestore yet. Create a new one above or click a default template.</p>';
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'config-item';

      const head = document.createElement('div');
      head.className = 'config-item-head';
      const idSpan = document.createElement('span');
      idSpan.className = 'config-item-id';
      idSpan.textContent = `/${item.id}`;
      const countSpan = document.createElement('span');
      countSpan.className = 'count-badge';
      const photoCount = Array.isArray(item.photos) ? item.photos.length : 0;
      countSpan.textContent = `${photoCount} photo${photoCount === 1 ? '' : 's'}`;
      head.append(idSpan, countSpan);

      const person = item.person || {};
      const title = document.createElement('h3');
      title.className = 'config-item-title';
      title.textContent = person.name
        ? `${person.headline || 'Happy Birthday'}, ${person.name}`
        : person.headline || item.id;

      const meta = document.createElement('p');
      meta.className = 'config-item-meta';
      meta.textContent = `Folder: ${person.username || 'custom'} · Updated: ${formatUpdatedAt(
        item.updatedAt
      )}`;

      const actions = document.createElement('div');
      actions.className = 'config-item-actions';

      const editLink = document.createElement('a');
      editLink.className = 'btn btn--primary btn--sm';
      editLink.href = `/configs/${encodeURIComponent(item.id)}`;
      editLink.textContent = 'Edit';

      const openLink = document.createElement('a');
      openLink.className = 'btn btn--ghost btn--sm';
      openLink.href = `/${encodeURIComponent(item.id)}`;
      openLink.textContent = 'Open Wish ↗';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn--ghost btn--sm';
      copyBtn.textContent = 'Copy Link';
      copyBtn.addEventListener('click', async () => {
        const shareUrl = `${window.location.origin}/${encodeURIComponent(item.id)}`;
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast(`Copied ${shareUrl}`);
        } catch {
          showToast(`Clipboard blocked — copy manually: ${shareUrl}`, true);
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn--danger btn--sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        if (!window.confirm(`Delete "/${item.id}" and its uploaded photos from Firestore?`)) {
          return;
        }
        delBtn.disabled = true;
        try {
          await deleteConfigWithUploads(item.id);
          showToast(`Deleted config "/${item.id}".`);
          await loadConfigsDashboard();
        } catch (err) {
          showToast(err.message || 'Failed to delete config.', true);
          delBtn.disabled = false;
        }
      });

      actions.append(editLink, openLink, copyBtn, delBtn);
      card.append(head, title, meta, actions);
      configsGridEl.appendChild(card);
    });
  } catch (err) {
    configsGridEl.innerHTML = '';
    const errWrap = document.createElement('div');
    errWrap.className = 'inline-row';
    const errMsg = document.createElement('p');
    errMsg.className = 'card-sub';
    errMsg.textContent = err.message || 'Failed to load configs from Firestore.';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn btn--ghost btn--sm';
    retryBtn.textContent = 'Retry';
    retryBtn.addEventListener('click', () => loadConfigsDashboard());
    errWrap.append(errMsg, retryBtn);
    configsGridEl.appendChild(errWrap);
    showToast(err.message || 'Failed to load configs from Firestore.', true);
  }
}

async function initListMode() {
  routeEyebrow.textContent = 'Protected Config Studio · /configs';
  pageTitle.textContent = 'All Birthday Configs';
  document.title = 'All Birthday Configs';

  configsListView.hidden = false;
  configsEditView.hidden = true;
  btnBackList.hidden = true;
  dbBadge.hidden = true;
  previewLink.hidden = true;
  btnReset.hidden = true;
  btnDeleteEdit.hidden = true;
  btnSave.hidden = true;

  newConfigIdInput.value = generateShortId();
  renderDefaultShortcuts();
  await loadConfigsDashboard();
}

/* ============================================================================
 * EDITOR MODE: /configs/{id}
 * ============================================================================ */

function populateUsernames() {
  const folders = Object.keys(manifest);
  const current = ((stateConfig.person && stateConfig.person.username) || '').trim();
  usernameSelect.innerHTML = '';

  const customOpt = document.createElement('option');
  customOpt.value = '';
  customOpt.textContent = 'Custom uploads only (no folder)';
  if (!current) {
    customOpt.selected = true;
  }
  usernameSelect.appendChild(customOpt);

  folders.forEach((folder) => {
    const opt = document.createElement('option');
    opt.value = folder;
    opt.textContent = `${folder} (${manifest[folder].length} photos)`;
    if (folder.toLowerCase() === current.toLowerCase()) {
      opt.selected = true;
    }
    usernameSelect.appendChild(opt);
  });
}

function populateMusicCategories(selectedCategory) {
  optMusicCategory.innerHTML = '';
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
      opt.textContent = `All Categories (${allLen} tracks)`;
    } else {
      const list =
        (musicManifest && musicManifest.categories && musicManifest.categories[cat]) || [];
      const label = cat.charAt(0).toUpperCase() + cat.slice(1);
      opt.textContent = list.length ? `${label} (${list.length} tracks)` : `${label} (0 tracks -> friend fallback)`;
    }
    if (cat.toLowerCase() === cleanSelected) {
      opt.selected = true;
    }
    optMusicCategory.appendChild(opt);
  });
}

function populateMusicOptions(category = 'friend', selectedIdx = 0, selectedBestIdx = 0) {
  const targets = [
    { el: optMusicStart, idx: selectedIdx },
    { el: optBookBestSong, idx: selectedBestIdx },
  ];
  const { tracks, usedFallback } = resolveMusicTracks(musicManifest, category);

  targets.forEach(({ el, idx: chosen }) => {
    if (!el) return;
    el.innerHTML = '';
    if (!tracks.length) {
      const opt = document.createElement('option');
      opt.value = '0';
      opt.textContent = 'No songs in user-data/music/';
      el.appendChild(opt);
      return;
    }

    tracks.forEach((fileName, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      const prefix = usedFallback ? 'Fallback · ' : '';
      opt.textContent = `${prefix}${String(idx + 1).padStart(2, '0')} · ${formatTrackTitle(fileName)}`;
      el.appendChild(opt);
    });
    const safeIdx = Math.min(Math.max(0, Number(chosen) || 0), tracks.length - 1);
    el.value = String(safeIdx);
  });
}

function syncPhotosFromState(useExistingConfigOrder) {
  const folder = usernameSelect.value.trim();

  if (!useExistingConfigOrder) {
    const preservedUploads = activePhotos.filter((p) => p.uploadId || p.pendingDataUrl);
    if (!folder) {
      activePhotos = preservedUploads;
      return;
    }
    const { chapters } = resolveChaptersForConfig(
      { person: { username: folder }, photos: [] },
      manifest
    );
    const folderPhotos = chapters.map((ch) => ({
      id: ch.id,
      uploadId: '',
      pendingDataUrl: '',
      fileName: ch.fileName || getBasename(ch.src),
      src: normalizePhotoSrc(ch.src),
      label: ch.label || '',
      ...(ch.title ? { title: ch.title } : {}),
      ...(ch.date ? { date: ch.date } : {}),
      caption: ch.caption || '',
      gradientStops: normalizeStopsToHex(ch.gradientStops),
    }));
    activePhotos = [...preservedUploads, ...folderPhotos];
    return;
  }

  const tempCfg = {
    ...stateConfig,
    person: { ...(stateConfig.person || {}), username: folder },
    photos: stateConfig.photos,
  };
  const { chapters } = resolveChaptersForConfig(tempCfg, manifest);
  activePhotos = chapters.map((ch) => ({
    id: ch.id,
    uploadId: ch.uploadId || '',
    pendingDataUrl: ch.pendingDataUrl || '',
    fileName: ch.fileName || getBasename(ch.src),
    src: ch.uploadId ? '' : normalizePhotoSrc(ch.src),
    label: ch.label || '',
    ...(ch.title ? { title: ch.title } : {}),
    ...(ch.date ? { date: ch.date } : {}),
    caption: ch.caption || '',
    gradientStops: normalizeStopsToHex(ch.gradientStops),
  }));
}

function renderPhotosList() {
  const username = usernameSelect.value.trim();
  photosListEl.innerHTML = '';
  photoCountEl.textContent = `${activePhotos.length} photo${activePhotos.length === 1 ? '' : 's'}`;
  photosSubtitleEl.textContent = username
    ? `Upload custom photos or customize folder /user-data/photos/${username}/.`
    : 'Upload custom photos from your device (stored in Firestore).';

  if (!activePhotos.length) {
    const empty = document.createElement('p');
    empty.className = 'card-sub';
    empty.textContent = 'No photos selected yet. Click "+ Upload Photos" or pick a folder above.';
    photosListEl.appendChild(empty);
    return;
  }

  activePhotos.forEach((photo, idx) => {
    const row = document.createElement('div');
    row.className = 'photo-row';

    const thumb = document.createElement('img');
    thumb.className = 'photo-thumb';
    thumb.alt = photo.fileName || `Photo ${idx + 1}`;

    if (photo.pendingDataUrl) {
      thumb.src = photo.pendingDataUrl;
    } else if (photo.uploadId) {
      if (uploadPreviewCache.has(photo.uploadId)) {
        thumb.src = uploadPreviewCache.get(photo.uploadId);
      } else {
        const targetUploadId = photo.uploadId;
        fetchUploadedPhoto(currentEditId, targetUploadId)
          .then((dataUrl) => {
            if (dataUrl) {
              uploadPreviewCache.set(targetUploadId, dataUrl);
              if (thumb.isConnected) {
                thumb.src = dataUrl;
              }
            } else if (thumb.isConnected) {
              thumb.alt = 'Uploaded photo not found in Firestore';
            }
          })
          .catch(() => {
            if (thumb.isConnected) {
              thumb.alt = 'Failed to load uploaded photo';
            }
          });
      }
    } else {
      thumb.src = photo.src;
    }

    const fields = document.createElement('div');
    fields.className = 'photo-fields';

    const fileTag = document.createElement('span');
    fileTag.className = 'photo-file';
    const badgeText = photo.pendingDataUrl
      ? `${photo.fileName} (ready to upload)`
      : photo.uploadId
      ? `${photo.fileName || photo.uploadId} (stored in Firestore)`
      : photo.fileName;
    fileTag.textContent = `${String(idx + 1).padStart(2, '0')} · ${badgeText}`;

    const labelWrap = document.createElement('label');
    labelWrap.className = 'field';
    const labelTitle = document.createElement('span');
    labelTitle.className = 'field-label';
    labelTitle.textContent = 'Label';
    const labelInput = document.createElement('input');
    labelInput.className = 'input';
    labelInput.type = 'text';
    labelInput.value = photo.label || '';
    labelInput.addEventListener('input', () => {
      photo.label = labelInput.value;
    });
    labelWrap.append(labelTitle, labelInput);

    const captionWrap = document.createElement('label');
    captionWrap.className = 'field';
    const captionTitle = document.createElement('span');
    captionTitle.className = 'field-label';
    captionTitle.textContent = 'Caption';
    const captionInput = document.createElement('input');
    captionInput.className = 'input';
    captionInput.type = 'text';
    captionInput.value = photo.caption || '';
    captionInput.placeholder = 'Optional caption for this memory';
    captionInput.addEventListener('input', () => {
      photo.caption = captionInput.value;
    });
    captionWrap.append(captionTitle, captionInput);

    const colorsWrap = document.createElement('div');
    colorsWrap.className = 'field';
    const colorsTitle = document.createElement('span');
    colorsTitle.className = 'field-label';
    colorsTitle.textContent = 'Gradient';
    const stopsRow = document.createElement('div');
    stopsRow.className = 'color-stops';

    const hexStops = normalizeStopsToHex(photo.gradientStops || DEFAULT_PALETTES[0]);
    photo.gradientStops = hexStops;

    hexStops.forEach((hex, stopIdx) => {
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.className = 'color-input';
      picker.value = hex;
      picker.title = `Gradient stop ${stopIdx + 1}`;
      picker.setAttribute('aria-label', `Photo ${idx + 1} gradient stop ${stopIdx + 1}`);
      picker.addEventListener('input', () => {
        photo.gradientStops[stopIdx] = picker.value;
      });
      stopsRow.appendChild(picker);
    });
    colorsWrap.append(colorsTitle, stopsRow);

    fields.append(fileTag, labelWrap, captionWrap, colorsWrap);

    const orderControls = document.createElement('div');
    orderControls.className = 'order-controls';

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'btn btn--ghost btn--sm';
    upBtn.textContent = '↑';
    upBtn.disabled = idx === 0;
    upBtn.title = 'Move up';
    upBtn.setAttribute('aria-label', `Move photo ${idx + 1} up`);
    upBtn.addEventListener('click', () => {
      if (idx === 0) return;
      const [item] = activePhotos.splice(idx, 1);
      activePhotos.splice(idx - 1, 0, item);
      markDirty(true);
      renderPhotosList();
    });

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'btn btn--ghost btn--sm';
    downBtn.textContent = '↓';
    downBtn.disabled = idx === activePhotos.length - 1;
    downBtn.title = 'Move down';
    downBtn.setAttribute('aria-label', `Move photo ${idx + 1} down`);
    downBtn.addEventListener('click', () => {
      if (idx >= activePhotos.length - 1) return;
      const [item] = activePhotos.splice(idx, 1);
      activePhotos.splice(idx + 1, 0, item);
      markDirty(true);
      renderPhotosList();
    });

    const swapBtn = document.createElement('button');
    swapBtn.type = 'button';
    swapBtn.className = 'btn btn--ghost btn--sm';
    swapBtn.textContent = '⇄';
    swapBtn.title = 'Swap image file in-place';
    swapBtn.dataset.swapIndex = String(idx);
    swapBtn.setAttribute('aria-label', `Swap photo ${idx + 1} image`);
    swapBtn.addEventListener('click', () => {
      swapTargetIndex = idx;
      fileSwapInput.click();
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn--danger btn--sm';
    removeBtn.textContent = '✕';
    removeBtn.title = 'Remove photo';
    removeBtn.setAttribute('aria-label', `Remove photo ${idx + 1}`);
    removeBtn.addEventListener('click', () => {
      activePhotos.splice(idx, 1);
      markDirty(true);
      renderPhotosList();
    });

    orderControls.append(upBtn, downBtn, swapBtn, removeBtn);
    row.append(thumb, fields, orderControls);
    photosListEl.appendChild(row);
  });
}

function populateForm() {
  populateUsernames();

  const person = stateConfig.person || {};
  nameInput.value = person.name || '';
  headlineInput.value = person.headline || '';
  eyebrowInput.value = person.eyebrow || '';
  wishesInput.value = person.wishes || '';
  messageInput.value = person.personalMessage || '';
  fromInput.value = person.from || '';
  if (letterStyleSelect) {
    letterStyleSelect.value = normalizeLetterStyle(person.letterStyle);
  }
  if (letterHandSizeInput) {
    letterHandSizeInput.value = normalizeLetterHandSize(person.letterHandSize);
  }
  if (letterAnimToggle) {
    letterAnimToggle.checked = person.letterAnimation !== false;
  }

  const music = stateConfig.music || {};
  const memoryBook = stateConfig.memoryBook || {};
  const activeCat = music.category || 'friend';
  populateMusicCategories(activeCat);
  populateMusicOptions(
    activeCat,
    music.startTrackIndex || 0,
    memoryBook.bestSongTrackIndex || 0
  );
  const celebration = stateConfig.celebration || {};
  const pandas = stateConfig.pandas || {};
  const cloth = stateConfig.cloth || {};

  optMusicEnabled.checked = music.enabled !== false;
  optMusicClip.value = music.clipDurationSec ?? 10;
  optBalloons.checked = celebration.balloonsEnabled !== false;
  optConfetti.checked = celebration.confettiOnPhotoChange !== false;
  if (optBeatSync) optBeatSync.checked = celebration.beatSyncEnabled !== false;
  if (optBeatSensitivity) {
    optBeatSensitivity.value = normalizeBeatSensitivity(celebration.beatSensitivity);
  }
  optHearts.checked = celebration.heartsEnabled !== false;

  optPandasEnabled.checked = pandas.enabled !== false;
  optPandasPreset.value = ['both', 'dancing_panda', 'purple_butterfly'].includes(pandas.spritePreset)
    ? pandas.spritePreset
    : 'both';
  optPandasRoam.value = pandas.roamArea === 'portrait' ? 'portrait' : 'viewport';
  optPandasCount.value = pandas.count ?? 4;
  optPandasFps.value = pandas.fps ?? 12;
  optPandasSize.value = pandas.size ?? 96;
  optPandasSpeed.value = pandas.speed ?? 55;

  optClothEnabled.checked = cloth.enabled !== false;
  optClothStiffness.value = cloth.stiffness ?? 0.24;

  const ascii = stateConfig.ascii || {};
  const morph = stateConfig.morph || {};
  const slideshow = stateConfig.slideshow || {};
  const photoReveal = stateConfig.photoReveal || {};

  optRevealEnabled.checked = photoReveal.enabled !== false;
  optAutoplay.checked = slideshow.startAutoPlay !== false;

  optRevealDelay.value = photoReveal.delayMs ?? 2000;
  optRevealFade.value = photoReveal.fadeDurationMs ?? 600;
  optAutoplayMs.value = normalizeSlideChangeMs(slideshow.autoPlayMs);
  optMorphMs.value = morph.durationMs ?? 1350;
  optMorphSwirl.value = morph.swirlPx ?? 32;
  optBrightness.value = ascii.brightness ?? 1.08;
  optContrast.value = ascii.contrast ?? 1.2;
  optTintStrength.value = (ascii.gradientTint && ascii.gradientTint.strength) ?? 0.34;
  optGlow.value = ascii.glowAlpha ?? 0.22;
  optCharset.value = ascii.charset || ' .,:;+*?%S#@';

  optBookEnabled.checked = memoryBook.enabled !== false;
  optBookAutoplay.checked = memoryBook.autoPlayPages !== false;
  optBookFairyEnabled.checked = memoryBook.fairyEnabled !== false;
  optBookMusicMode.value = memoryBook.musicMode === 'best_song' ? 'best_song' : 'playlist';
  optBookFairyCount.value = normalizeFairyCount(memoryBook.fairyCount);
  optBookPuzzlePieces.value = String(normalizePuzzlePieces(memoryBook.puzzlePieces));
  optBookFairySpeed.value = normalizeFairySpeed(memoryBook.fairySpeed);
  optBookFairySize.value = Number.isFinite(Number(memoryBook.fairySize))
    ? Number(memoryBook.fairySize)
    : 92;
  optBookPageMs.value = normalizeBookPageMs(memoryBook.pageDurationMs);
  optBookGlitter.value = Number.isFinite(Number(memoryBook.glitterParticles))
    ? Number(memoryBook.glitterParticles)
    : 1800;
  optBookCoverTitle.value = memoryBook.coverTitle || 'A Little Book of Memories';
  optBookIntroQuote.value =
    memoryBook.introQuote ||
    'A collection of beautiful moments, little smiles, and memories worth cherishing forever.';
  optBookClosingTitle.value = memoryBook.closingTitle || 'More Beautiful Moments Ahead';
  optBookClosingSubtitle.value =
    memoryBook.closingSubtitle || 'Wishing you countless reasons to smile.';

  syncPhotosFromState(true);
  renderPhotosList();
}

function buildUpdatedConfig() {
  const activeUser = usernameSelect.value.trim();

  return {
    ...stateConfig,
    person: {
      ...(stateConfig.person || {}),
      name: nameInput.value,
      username: activeUser,
      headline: headlineInput.value,
      eyebrow: eyebrowInput.value,
      wishes: wishesInput.value,
      personalMessage: messageInput.value,
      from: fromInput.value,
      letterStyle: letterStyleSelect ? normalizeLetterStyle(letterStyleSelect.value) : 'parchment',
      letterHandSize: normalizeLetterHandSize(
        letterHandSizeInput ? letterHandSizeInput.value : 104
      ),
      letterAnimation: letterAnimToggle ? letterAnimToggle.checked : true,
    },
    photos: activePhotos.map((p) => ({
      id: p.id,
      ...(p.uploadId ? { uploadId: p.uploadId } : {}),
      ...(p.fileName ? { fileName: p.fileName } : {}),
      src: p.uploadId ? '' : normalizePhotoSrc(p.src),
      label: p.label,
      ...(p.title ? { title: String(p.title).slice(0, 120) } : {}),
      ...(p.date ? { date: String(p.date).slice(0, 60) } : {}),
      caption: p.caption,
      gradientStops: normalizeStopsToRgb(p.gradientStops),
    })),
    music: {
      enabled: optMusicEnabled.checked,
      category: optMusicCategory.value || 'friend',
      startTrackIndex: Math.max(0, Math.round(readNumberInput(optMusicStart, 0, 0))),
      clipDurationSec: readNumberInput(optMusicClip, 10, 0, 600),
    },
    celebration: {
      balloonsEnabled: optBalloons.checked,
      confettiOnPhotoChange: optConfetti.checked,
      heartsEnabled: optHearts.checked,
      beatSyncEnabled: optBeatSync ? optBeatSync.checked : true,
      beatSensitivity: optBeatSensitivity
        ? normalizeBeatSensitivity(optBeatSensitivity.value)
        : 'medium',
    },
    pandas: {
      ...(stateConfig.pandas || {}),
      enabled: optPandasEnabled.checked,
      spritePreset: optPandasPreset.value || 'both',
      roamArea: optPandasRoam.value === 'portrait' ? 'portrait' : 'viewport',
      count: Math.round(readNumberInput(optPandasCount, 4, 1, 12)),
      fps: Math.round(readNumberInput(optPandasFps, 12, 4, 30)),
      size: Math.round(readNumberInput(optPandasSize, 96, 40, 200)),
      speed: readNumberInput(optPandasSpeed, 55, 0, 220),
    },
    cloth: {
      ...(stateConfig.cloth || {}),
      enabled: optClothEnabled.checked,
      stiffness: readNumberInput(optClothStiffness, 0.24, 0.05, 0.6),
    },
    ascii: {
      ...(stateConfig.ascii || {}),
      charset: optCharset.value.length >= 2 ? optCharset.value : ' .,:;+*?%S#@',
      brightness: readNumberInput(optBrightness, 1.08, 0.5, 2),
      contrast: readNumberInput(optContrast, 1.2, 0.5, 2.5),
      glowAlpha: readNumberInput(optGlow, 0.22, 0, 1),
      gradientTint: {
        ...((stateConfig.ascii && stateConfig.ascii.gradientTint) || { enabled: true }),
        strength: readNumberInput(optTintStrength, 0.34, 0, 1),
        stops: normalizeStopsToRgb(
          (stateConfig.ascii && stateConfig.ascii.gradientTint && stateConfig.ascii.gradientTint.stops) ||
            DEFAULT_PALETTES[0]
        ),
      },
    },
    morph: {
      ...(stateConfig.morph || {}),
      durationMs: Math.round(readNumberInput(optMorphMs, 1350, 300)),
      swirlPx: readNumberInput(optMorphSwirl, 32, 0, 120),
    },
    slideshow: {
      ...(stateConfig.slideshow || {}),
      autoPlayMs: normalizeSlideChangeMs(readNumberInput(optAutoplayMs, 5000, 100, 20000)),
      startAutoPlay: optAutoplay.checked,
    },
    photoReveal: {
      enabled: optRevealEnabled.checked,
      delayMs: Math.round(readNumberInput(optRevealDelay, 2000, 0, 30000)),
      fadeDurationMs: Math.round(readNumberInput(optRevealFade, 600, 0, 10000)),
    },
    memoryBook: {
      enabled: optBookEnabled.checked,
      autoPlayPages: optBookAutoplay.checked,
      fairyEnabled: optBookFairyEnabled.checked,
      musicMode: optBookMusicMode.value === 'best_song' ? 'best_song' : 'playlist',
      fairyCount: normalizeFairyCount(readNumberInput(optBookFairyCount, 4, 1, 12)),
      puzzlePieces: normalizePuzzlePieces(readNumberInput(optBookPuzzlePieces, 0, 0, 12)),
      fairySpeed: normalizeFairySpeed(readNumberInput(optBookFairySpeed, 1, 0.4, 3)),
      fairySize: Math.round(readNumberInput(optBookFairySize, 92, 48, 160)),
      pageDurationMs: normalizeBookPageMs(readNumberInput(optBookPageMs, 4500, 1500, 30000)),
      glitterParticles: Math.round(readNumberInput(optBookGlitter, 1800, 0, 5000)),
      bestSongTrackIndex: Math.max(0, Math.round(readNumberInput(optBookBestSong, 0, 0))),
      coverTitle: optBookCoverTitle.value.trim() || 'A Little Book of Memories',
      introQuote:
        optBookIntroQuote.value.trim() ||
        'A collection of beautiful moments, little smiles, and memories worth cherishing forever.',
      closingTitle: optBookClosingTitle.value.trim() || 'More Beautiful Moments Ahead',
      closingSubtitle:
        optBookClosingSubtitle.value.trim() || 'Wishing you countless reasons to smile.',
    },
  };
}

async function flushPendingUploads(targetId, user) {
  const pendingUploads = activePhotos.filter((p) => p.pendingDataUrl && p.uploadId);
  for (let i = 0; i < pendingUploads.length; i++) {
    const p = pendingUploads[i];
    btnSave.textContent = `Uploading ${i + 1}/${pendingUploads.length}...`;
    await saveUploadedPhoto(targetId, p.uploadId, p.pendingDataUrl, 'image/jpeg', user);
    uploadPreviewCache.set(p.uploadId, p.pendingDataUrl);
    if (targetId === currentEditId) {
      knownServerUploadIds.add(p.uploadId);
    }
    delete p.pendingDataUrl;
  }
}

async function handleSave() {
  const user = getCurrentUser() || signedInUser;
  if (!user || !isAuthorizedEditorEmail(user.email, user.emailVerified)) {
    showToast('Please sign in with an authorized, verified editor account first.', true);
    return;
  }

  if (activeEditorMode === 'json') {
    const applied = applyJsonEditorToState();
    if (!applied.ok) {
      showToast('Fix the JSON errors before saving to Firestore.', true);
      return;
    }
  }

  btnSave.disabled = true;
  btnSave.textContent = 'Saving...';

  try {
    await flushPendingUploads(currentEditId, user);
    btnSave.textContent = 'Saving config...';
    const nextConfig = buildUpdatedConfig();
    stateConfig = nextConfig;
    await saveConfigDoc(currentEditId, nextConfig, user);

    const activeUploadIds = new Set(
      activePhotos.map((p) => p && p.uploadId).filter(Boolean)
    );
    const staleUploadIds = Array.from(knownServerUploadIds).filter(
      (uid) => !activeUploadIds.has(uid)
    );
    if (staleUploadIds.length > 0) {
      await Promise.allSettled(
        staleUploadIds.map((uid) => deleteUploadedPhoto(currentEditId, uid))
      );
      staleUploadIds.forEach((uid) => knownServerUploadIds.delete(uid));
    }
    activeUploadIds.forEach((uid) => knownServerUploadIds.add(uid));

    existsInFirestore = true;
    markDirty(false);

    renderPhotosList();
    if (activeEditorMode === 'json') {
      syncJsonEditorFromForm();
    }
    dbBadge.textContent = 'Saved in Firestore';
    dbBadge.classList.remove('is-readonly');
    dbBadge.classList.add('is-ready');
    btnDeleteEdit.hidden = false;
    showToast(`Saved config for "/${currentEditId}" to Firestore.`);
  } catch (err) {
    showToast(err.message || 'Failed to save config to Firestore.', true);
  } finally {
    btnSave.disabled = false;
    btnSave.textContent = 'Save to Firestore';
  }
}

function updateJsonMetrics(text) {
  if (!jsonMetrics) return;
  const lines = text ? text.split(/\r?\n/).length : 0;
  jsonMetrics.textContent = `${lines} line${lines === 1 ? '' : 's'} · ${text.length.toLocaleString()} chars`;
}

function renderJsonValidation(result) {
  if (!jsonStatusPill || !jsonErrorBox || !configJsonEditor) return;

  if (result.ok) {
    jsonStatusPill.textContent = 'Valid JSON · Schema OK';
    jsonStatusPill.classList.remove('is-error');
    jsonStatusPill.classList.add('is-ready');
    configJsonEditor.classList.remove('is-invalid');
    jsonErrorBox.hidden = true;
    jsonErrorBox.textContent = '';
    return;
  }

  const count = result.errors.length;
  jsonStatusPill.textContent = `${count} error${count === 1 ? '' : 's'}`;
  jsonStatusPill.classList.remove('is-ready');
  jsonStatusPill.classList.add('is-error');
  configJsonEditor.classList.add('is-invalid');

  jsonErrorBox.innerHTML = '';
  const list = document.createElement('ul');
  result.errors.forEach((msg) => {
    const li = document.createElement('li');
    li.textContent = msg;
    list.appendChild(li);
  });
  jsonErrorBox.appendChild(list);
  jsonErrorBox.hidden = false;
}

function syncJsonEditorFromForm() {
  if (!configJsonEditor) return;
  const current = buildUpdatedConfig();
  stateConfig = current;
  const formatted = JSON.stringify(extractEditableConfig(current), null, 2);
  configJsonEditor.value = formatted;
  updateJsonMetrics(formatted);
  renderJsonValidation({ ok: true, errors: [] });
  if (jsonPendingNote) {
    jsonPendingNote.hidden = !activePhotos.some((p) => Boolean(p.pendingDataUrl));
  }
}

function applyJsonEditorToState({ format = false } = {}) {
  if (!configJsonEditor) return { ok: true, config: stateConfig };

  const previousByUploadId = new Map();
  activePhotos.forEach((p) => {
    if (p && p.uploadId) {
      previousByUploadId.set(p.uploadId, {
        pendingDataUrl: p.pendingDataUrl || '',
        fileName: p.fileName || '',
      });
    }
  });

  const result = validateEditableConfigJson(
    configJsonEditor.value,
    currentEditId,
    baseConfig,
    manifest
  );
  renderJsonValidation(result);
  if (!result.ok) {
    return result;
  }

  const hydratedPhotos = (result.config.photos || []).map((entry) => {
    if (entry.uploadId && previousByUploadId.has(entry.uploadId)) {
      const prev = previousByUploadId.get(entry.uploadId);
      return {
        ...entry,
        ...(prev.pendingDataUrl ? { pendingDataUrl: prev.pendingDataUrl } : {}),
        ...(prev.fileName ? { fileName: prev.fileName } : {}),
      };
    }
    return entry;
  });

  stateConfig = {
    ...result.config,
    photos: hydratedPhotos,
  };
  populateForm();

  if (format) {
    configJsonEditor.value = result.formattedJson;
    updateJsonMetrics(result.formattedJson);
  }
  if (jsonPendingNote) {
    jsonPendingNote.hidden = !activePhotos.some((p) => Boolean(p.pendingDataUrl));
  }
  return { ok: true, config: stateConfig };
}

function applyEditorModeUI(mode) {
  activeEditorMode = mode;
  const isJson = mode === 'json';
  if (configsFormPanel) configsFormPanel.hidden = isJson;
  if (configsJsonPanel) configsJsonPanel.hidden = !isJson;
  if (btnModeForm) {
    btnModeForm.classList.toggle('is-active', !isJson);
    btnModeForm.setAttribute('aria-selected', String(!isJson));
  }
  if (btnModeJson) {
    btnModeJson.classList.toggle('is-active', isJson);
    btnModeJson.setAttribute('aria-selected', String(isJson));
  }
}

function setEditorMode(nextMode) {
  if (nextMode === activeEditorMode) return;
  if (nextMode === 'json') {
    syncJsonEditorFromForm();
    applyEditorModeUI('json');
    return;
  }

  const applied = applyJsonEditorToState();
  if (!applied.ok) {
    showToast('Fix the JSON errors before switching back to Form Editor.', true);
    return;
  }
  applyEditorModeUI('form');
}

async function handlePhotoFilesSelected(fileList) {
  const allFiles = Array.from(fileList || []);
  if (!allFiles.length) return;
  const files = allFiles.filter((f) => f.type.startsWith('image/'));
  if (!files.length) {
    fileUploadInput.value = '';
    showToast('Please select image files (JPG, PNG, WebP, etc.).', true);
    return;
  }

  btnUploadPhotos.disabled = true;
  btnUploadPhotos.textContent = 'Compressing...';

  try {
    for (const file of files) {
      const dataUrl = await compressImageFile(file);
      const uploadId = makeUploadId();
      const idx = activePhotos.length;
      const num = String(idx + 1).padStart(2, '0');
      activePhotos.push({
        id: uploadId,
        uploadId,
        pendingDataUrl: dataUrl,
        fileName: file.name,
        src: '',
        label: `Memory ${num}`,
        caption: '',
        gradientStops: [...DEFAULT_PALETTES[idx % DEFAULT_PALETTES.length]],
      });
    }
    markDirty(true);
    renderPhotosList();
    const skipped = allFiles.length - files.length;
    const skippedMsg = skipped > 0 ? ` (skipped ${skipped} non-image file${skipped === 1 ? '' : 's'})` : '';
    showToast(
      `Added ${files.length} photo${files.length === 1 ? '' : 's'}${skippedMsg}. Click "Save to Firestore" to publish.`
    );
  } catch (err) {
    showToast(err.message || 'Failed to process image upload.', true);
  } finally {
    fileUploadInput.value = '';
    btnUploadPhotos.disabled = false;
    btnUploadPhotos.textContent = '+ Upload Photos';
  }
}

async function initEditMode(id) {
  if (!isValidConfigId(id)) {
    window.location.replace('/configs');
    return;
  }

  currentEditId = id;
  routeEyebrow.textContent = `Protected Config Studio · /configs/${id}`;
  pageTitle.textContent = `Edit: ${id}`;
  document.title = `Config · ${id}`;
  wishUrlPreview.textContent = `/${id}`;
  renameIdInput.value = id;
  previewLink.href = `/${encodeURIComponent(id)}`;

  configsListView.hidden = true;
  configsEditView.hidden = false;
  applyEditorModeUI('form');
  btnBackList.hidden = false;
  dbBadge.hidden = false;
  previewLink.hidden = false;
  btnReset.hidden = false;
  btnSave.hidden = false;

  try {
    const remoteDoc = await fetchConfigDoc(id);
    if (remoteDoc) {
      existsInFirestore = true;
      knownServerUploadIds = new Set(
        (Array.isArray(remoteDoc.photos) ? remoteDoc.photos : [])
          .map((p) => p && p.uploadId)
          .filter(Boolean)
      );
      stateConfig = mergeConfigWithDefaults(remoteDoc, id, baseConfig, manifest);
      dbBadge.textContent = 'Loaded from Firestore';
      dbBadge.classList.remove('is-readonly');
      dbBadge.classList.add('is-ready');
      btnDeleteEdit.hidden = false;
    } else {
      existsInFirestore = false;
      knownServerUploadIds = new Set();
      stateConfig = buildDefaultConfigForId(id, baseConfig, manifest);
      dbBadge.textContent = 'Default Template (Unsaved)';
      dbBadge.classList.remove('is-ready');
      dbBadge.classList.add('is-readonly');
      btnDeleteEdit.hidden = true;
    }
  } catch (err) {
    existsInFirestore = false;
    knownServerUploadIds = new Set();
    stateConfig = buildDefaultConfigForId(id, baseConfig, manifest);
    dbBadge.textContent = 'Default Template';
    dbBadge.classList.remove('is-ready');
    dbBadge.classList.add('is-readonly');
    btnDeleteEdit.hidden = true;
    showToast(`Loaded default config for "/${id}": ${err.message}`, true);
  }

  populateForm();
  markDirty(false);
}

/* ============================================================================
 * AUTH GATE & BOOTSTRAP
 * ============================================================================ */

function handleAuthUpdate(user) {
  signedInUser = user;

  if (!user) {
    studioShell.hidden = true;
    authGate.hidden = false;
    authGateMsg.textContent =
      'Only authorized editors can access /configs and /configs/{id}.';
    btnGateSignin.textContent = 'Sign in with Google';
    studioInitialized = false;
    return;
  }

  const email = user.email || '';
  if (user.emailVerified === false) {
    studioShell.hidden = true;
    authGate.hidden = false;
    authGateMsg.textContent = `Signed in as ${email}, but your email is not verified. Please use a verified Google account.`;
    btnGateSignin.textContent = 'Switch Google Account';
    studioInitialized = false;
    return;
  }

  if (!isAuthorizedEditorEmail(email, user.emailVerified)) {
    studioShell.hidden = true;
    authGate.hidden = false;
    authGateMsg.textContent = `Signed in as ${email}. Only ${AUTHORIZED_EDITOR_EMAILS.join(
      ' and '
    )} can access configs.`;
    btnGateSignin.textContent = 'Switch Google Account';
    studioInitialized = false;
    return;
  }

  authGate.hidden = true;
  studioShell.hidden = false;
  authUserBadge.textContent = `${email} ✓`;

  if (!studioInitialized) {
    studioInitialized = true;
    if (route.mode === 'configs-edit') {
      initEditMode(route.id);
    } else {
      initListMode();
    }
  }
}

btnGateSignin.addEventListener('click', async () => {
  try {
    if (signedInUser) {
      await signOutUser();
    }
    await signInWithGoogle();
  } catch (err) {
    authGateMsg.textContent = err.message || 'Google sign-in failed.';
  }
});

btnSignout.addEventListener('click', async () => {
  try {
    await signOutUser();
  } catch (err) {
    showToast(err.message || 'Failed to sign out.', true);
  }
});

if (toastEl) {
  toastEl.addEventListener('click', () => {
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastEl.hidden = true;
  });
}

// List mode events
btnRegenId.addEventListener('click', () => {
  newConfigIdInput.value = generateShortId();
});

btnRefreshList.addEventListener('click', () => {
  loadConfigsDashboard();
});

createConfigForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const slug = newConfigIdInput.value.trim();
  if (!isValidConfigId(slug)) {
    showToast('Invalid ID. Use 1–64 letters, numbers, hyphens, or underscores (not "configs").', true);
    return;
  }
  window.location.href = `/configs/${encodeURIComponent(slug)}`;
});

// Edit mode events
renameForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const newId = renameIdInput.value.trim();
  if (!isValidConfigId(newId)) {
    showToast('Invalid ID. Use 1–64 letters, numbers, hyphens, or underscores (not "configs").', true);
    return;
  }
  if (newId === currentEditId) {
    showToast('Enter a different ID to rename.');
    return;
  }

  const user = getCurrentUser() || signedInUser;
  if (!user || !isAuthorizedEditorEmail(user.email, user.emailVerified)) {
    showToast('Authorized, verified sign-in required to rename.', true);
    return;
  }

  if (btnRenameId) {
    btnRenameId.disabled = true;
    btnRenameId.textContent = 'Renaming...';
  }

  try {
    if (activeEditorMode === 'json') {
      const applied = applyJsonEditorToState();
      if (!applied.ok) {
        showToast('Fix the JSON errors before renaming.', true);
        return;
      }
    }

    const existingTarget = await fetchConfigDoc(newId);
    if (existingTarget) {
      showToast(`ID "${newId}" already exists in Firestore.`, true);
      return;
    }

    if (existsInFirestore) {
      await flushPendingUploads(currentEditId, user);
      const nextConfig = buildUpdatedConfig();
      await renameConfigDoc(currentEditId, newId, nextConfig, user);
    } else {
      await flushPendingUploads(newId, user);
      const nextConfig = buildUpdatedConfig();
      await saveConfigDoc(newId, nextConfig, user);
    }

    markDirty(false);
    window.location.href = `/configs/${encodeURIComponent(newId)}`;
  } catch (err) {
    showToast(err.message || 'Failed to rename config.', true);
  } finally {
    if (btnRenameId) {
      btnRenameId.disabled = false;
      btnRenameId.textContent = 'Rename ID';
    }
  }
});

btnDeleteEdit.addEventListener('click', async () => {
  if (!existsInFirestore) return;
  if (!window.confirm(`Delete "/${currentEditId}" and its uploaded photos from Firestore?`)) {
    return;
  }
  try {
    await deleteConfigWithUploads(currentEditId);
    markDirty(false);
    activePhotos = [];
    window.location.href = '/configs';
  } catch (err) {
    showToast(err.message || 'Failed to delete config.', true);
  }
});

usernameSelect.addEventListener('change', () => {
  syncPhotosFromState(false);
  renderPhotosList();
});

optMusicCategory.addEventListener('change', () => {
  populateMusicOptions(optMusicCategory.value, 0, 0);
});

btnUploadPhotos.addEventListener('click', () => fileUploadInput.click());
fileUploadInput.addEventListener('change', (event) => handlePhotoFilesSelected(event.target.files));

fileSwapInput.addEventListener('change', async (event) => {
  const file = event.target.files && event.target.files[0];
  const idx = swapTargetIndex;
  swapTargetIndex = null;
  fileSwapInput.value = '';
  if (!file || idx === null || !activePhotos[idx]) return;
  if (!file.type.startsWith('image/')) {
    showToast('Please select an image file to swap.', true);
    return;
  }

  const activeSwapBtn = photosListEl.querySelector(`button[data-swap-index="${idx}"]`);
  if (activeSwapBtn) {
    activeSwapBtn.disabled = true;
    activeSwapBtn.textContent = '…';
  }

  try {
    const dataUrl = await compressImageFile(file);
    const uploadId = makeUploadId();
    const current = activePhotos[idx];
    activePhotos[idx] = {
      ...current,
      id: uploadId,
      uploadId,
      pendingDataUrl: dataUrl,
      fileName: file.name,
      src: '',
    };
    markDirty(true);
    renderPhotosList();
    showToast(`Swapped image #${idx + 1} with ${file.name}. Click "Save to Firestore" to publish.`);
  } catch (err) {
    showToast(err.message || 'Failed to swap image.', true);
  } finally {
    if (activeSwapBtn && activeSwapBtn.isConnected) {
      activeSwapBtn.disabled = false;
      activeSwapBtn.textContent = '⇄';
    }
  }
});

btnClearPhotos.addEventListener('click', () => {
  activePhotos = [];
  markDirty(true);
  renderPhotosList();
  showToast('Cleared photo list. Upload new photos or switch folder, then save.');
});

btnReset.addEventListener('click', () => {
  stateConfig = buildDefaultConfigForId(currentEditId, baseConfig, manifest);
  populateForm();
  if (activeEditorMode === 'json') {
    syncJsonEditorFromForm();
  }
  markDirty(true);
  showToast(`Reset form to default template for "/${currentEditId}". Click "Save to Firestore" to publish.`);
});

if (configsFormPanel) {
  const onFormMutate = () => markDirty(true);
  configsFormPanel.addEventListener('input', onFormMutate);
  configsFormPanel.addEventListener('change', onFormMutate);
}

if (btnModeForm) {
  btnModeForm.addEventListener('click', () => setEditorMode('form'));
}

if (btnModeJson) {
  btnModeJson.addEventListener('click', () => setEditorMode('json'));
}

if (configJsonEditor) {
  configJsonEditor.addEventListener('input', () => {
    markDirty(true);
    updateJsonMetrics(configJsonEditor.value);
    window.clearTimeout(jsonValidationTimer);
    jsonValidationTimer = window.setTimeout(() => {
      const res = validateEditableConfigJson(
        configJsonEditor.value,
        currentEditId,
        baseConfig,
        manifest
      );
      renderJsonValidation(res);
    }, 180);
  });

  configJsonEditor.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const start = configJsonEditor.selectionStart;
    const end = configJsonEditor.selectionEnd;
    const value = configJsonEditor.value;
    configJsonEditor.value = `${value.slice(0, start)}  ${value.slice(end)}`;
    configJsonEditor.selectionStart = configJsonEditor.selectionEnd = start + 2;
    updateJsonMetrics(configJsonEditor.value);
  });
}

if (btnJsonCopy) {
  btnJsonCopy.addEventListener('click', async () => {
    const text = configJsonEditor ? configJsonEditor.value : '';
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied full config JSON to clipboard.');
    } catch {
      showToast('Clipboard blocked — select all in the JSON box and copy manually.', true);
    }
  });
}

if (btnJsonFormat) {
  btnJsonFormat.addEventListener('click', () => {
    const applied = applyJsonEditorToState({ format: true });
    if (applied.ok) {
      markDirty(true);
      showToast('Formatted JSON and synced with form.');
    } else {
      showToast('Cannot format: fix JSON errors shown below.', true);
    }
  });
}

if (btnJsonImport && jsonFileInput) {
  btnJsonImport.addEventListener('click', () => jsonFileInput.click());
  jsonFileInput.addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    jsonFileInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      configJsonEditor.value = text;
      updateJsonMetrics(text);
      markDirty(true);
      const applied = applyJsonEditorToState({ format: true });
      if (applied.ok) {
        showToast(`Imported "${file.name}". Click "Save to Firestore" to publish.`);
      } else {
        showToast(`Imported "${file.name}" with validation errors — fix them below.`, true);
      }
    } catch (err) {
      showToast(err.message || 'Failed to read JSON file.', true);
    }
  });
}

if (btnJsonDownload) {
  btnJsonDownload.addEventListener('click', () => {
    const text = configJsonEditor ? configJsonEditor.value : '';
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentEditId || 'birthday'}-config.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });
}

btnSave.addEventListener('click', handleSave);

window.addEventListener('beforeunload', (event) => {
  if (!isDirty && !activePhotos.some((p) => Boolean(p && p.pendingDataUrl))) {
    return;
  }
  event.preventDefault();
  event.returnValue = '';
});

observeAuth(handleAuthUpdate);
