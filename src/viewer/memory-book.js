import { BookGlitterBurst } from '../effects/book-glitter.js';
import { FairyPuzzleOrchestrator } from '../effects/fairy-puzzle.js';
import {
  buildMemoryBookPages,
  normalizeBookPageMs,
  normalizeFairyCount,
  normalizeFairySpeed,
  normalizePuzzlePieces,
  resolvePuzzlePieceCount,
} from '../shared/config-utils.js';

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createSvgMarkup(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html.trim();
  return wrap.firstElementChild;
}

const BUTTERFLY_BADGE_SVG = `
  <svg viewBox="0 0 64 56" class="mb-deco mb-deco--butterfly" aria-hidden="true">
    <path d="M31 28 C20 8, 4 10, 8 26 C11 35, 22 33, 31 28Z" fill="#c79cf0" stroke="#7d4fa3" stroke-width="1.4"/>
    <path d="M33 28 C44 8, 60 10, 56 26 C53 35, 42 33, 33 28Z" fill="#d8b4f8" stroke="#7d4fa3" stroke-width="1.4"/>
    <path d="M31 30 C21 32, 12 43, 18 48 C25 52, 30 41, 31 30Z" fill="#b483e0" stroke="#7d4fa3" stroke-width="1.3"/>
    <path d="M33 30 C43 32, 52 43, 46 48 C39 52, 34 41, 33 30Z" fill="#c79cf0" stroke="#7d4fa3" stroke-width="1.3"/>
    <ellipse cx="32" cy="30" rx="2.2" ry="12" fill="#4f2d6d"/>
  </svg>
`;

const LAVENDER_SPRIG_SVG = `
  <svg viewBox="0 0 60 120" class="mb-deco mb-deco--lavender" aria-hidden="true">
    <path d="M30 114 Q28 70 31 18" stroke="#7a6855" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="24" cy="24" rx="5" ry="3.5" transform="rotate(-25 24 24)" fill="#a576d1"/>
    <ellipse cx="36" cy="28" rx="5" ry="3.5" transform="rotate(25 36 28)" fill="#b98ce3"/>
    <ellipse cx="23" cy="38" rx="5.5" ry="3.5" transform="rotate(-22 23 38)" fill="#9663c7"/>
    <ellipse cx="37" cy="43" rx="5.5" ry="3.5" transform="rotate(22 37 43)" fill="#b98ce3"/>
    <ellipse cx="24" cy="54" rx="5.2" ry="3.5" transform="rotate(-18 24 54)" fill="#a576d1"/>
    <ellipse cx="36" cy="59" rx="5.2" ry="3.5" transform="rotate(18 36 59)" fill="#c9a1ee"/>
    <ellipse cx="30" cy="14" rx="4.2" ry="5.5" fill="#b98ce3"/>
  </svg>
`;

const FLOWER_SVG = `
  <svg viewBox="0 0 64 64" class="mb-deco mb-deco--flower" aria-hidden="true">
    <g transform="translate(32 32)">
      <ellipse cx="0" cy="-14" rx="8" ry="12" fill="#f5a7bc"/>
      <ellipse cx="13" cy="-4" rx="8" ry="12" transform="rotate(72 13 -4)" fill="#f8b7c9"/>
      <ellipse cx="8" cy="12" rx="8" ry="12" transform="rotate(144 8 12)" fill="#f29db5"/>
      <ellipse cx="-8" cy="12" rx="8" ry="12" transform="rotate(-144 -8 12)" fill="#f8b7c9"/>
      <ellipse cx="-13" cy="-4" rx="8" ry="12" transform="rotate(-72 -13 -4)" fill="#f5a7bc"/>
      <circle cx="0" cy="0" r="6.5" fill="#ffe194"/>
    </g>
  </svg>
`;

const RIBBON_BOW_SVG = `
  <svg viewBox="0 0 90 110" class="mb-deco mb-deco--bow" aria-hidden="true">
    <path d="M44 48 C18 22, 8 38, 16 54 C24 66, 38 56, 44 48Z" fill="#b777d6" stroke="#8f53af" stroke-width="1.5"/>
    <path d="M46 48 C72 22, 82 38, 74 54 C66 66, 52 56, 46 48Z" fill="#c78de3" stroke="#8f53af" stroke-width="1.5"/>
    <path d="M42 54 L22 98 L36 92 L45 60Z" fill="#a867c9"/>
    <path d="M48 54 L68 98 L54 92 L45 60Z" fill="#b979d8"/>
    <rect x="38" y="42" width="14" height="14" rx="6" fill="#d9aaf0" stroke="#8f53af" stroke-width="1.4"/>
  </svg>
`;

export class MemoryBookController {
  constructor({
    overlayEl,
    chapters = [],
    config = {},
    spriteManifest = {},
    resolveImageUrl,
    reducedMotion = false,
    onClose,
    onMusicToggle,
    onMusicNext,
  }) {
    this.overlayEl = overlayEl;
    this.chapters = chapters;
    this.config = config;
    this.spriteManifest = spriteManifest || {};
    this.resolveImageUrl = resolveImageUrl;
    this.reducedMotion = Boolean(reducedMotion);
    this.onClose = typeof onClose === 'function' ? onClose : () => {};
    this.onMusicToggle = typeof onMusicToggle === 'function' ? onMusicToggle : null;
    this.onMusicNext = typeof onMusicNext === 'function' ? onMusicNext : null;

    this.pages = buildMemoryBookPages(chapters, config);
    this.activeIndex = 0;
    this.isOpen = false;
    this.isAutoFlipping = false;
    this.flipTimer = null;
    this.fairyDelayTimer = null;
    this.transitionTimers = new Set();
    this.renderToken = 0;
    this.imageUrls = new Map();
    this.glitterBurst = null;
    this.fairyPuzzle = null;

    this.stageEl = null;
    this.pageHostEl = null;
    this.counterEl = null;
    this.autoBtn = null;
    this.musicControlsEl = null;
    this.musicLabelEl = null;
    this.musicToggleBtn = null;
    this.musicNextBtn = null;
    this.dotsEl = null;
    this.prevBtn = null;
    this.nextBtn = null;

    this.renderShell();
  }

  getBookStageElement() {
    return this.stageEl;
  }

  renderShell() {
    if (!this.overlayEl) return;
    this.overlayEl.innerHTML = '';

    const topBar = createEl('div', 'mb-topbar');
    const backBtn = createEl('button', 'mb-pill-btn', '← Back to ASCII');
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => this.close());

    const centerMeta = createEl('div', 'mb-meta');
    this.counterEl = createEl('span', 'mb-counter', 'Cover');
    this.musicControlsEl = createEl('div', 'mb-music-controls');
    this.musicControlsEl.hidden = true;
    this.musicToggleBtn = createEl('button', 'mb-music-mini-btn', '♪ Pause');
    this.musicToggleBtn.type = 'button';
    this.musicToggleBtn.addEventListener('click', () => {
      if (this.onMusicToggle) this.onMusicToggle();
    });
    this.musicLabelEl = createEl('span', 'mb-music-pill', '');
    this.musicNextBtn = createEl('button', 'mb-music-mini-btn', '⏭');
    this.musicNextBtn.type = 'button';
    this.musicNextBtn.title = 'Next song in playlist';
    this.musicNextBtn.hidden = true;
    this.musicNextBtn.addEventListener('click', () => {
      if (this.onMusicNext) this.onMusicNext();
    });
    this.musicControlsEl.append(this.musicToggleBtn, this.musicLabelEl, this.musicNextBtn);
    centerMeta.append(this.counterEl, this.musicControlsEl);

    this.autoBtn = createEl('button', 'mb-pill-btn', 'Auto Flip');
    this.autoBtn.type = 'button';
    this.autoBtn.setAttribute('aria-pressed', 'false');
    this.autoBtn.addEventListener('click', () => {
      if (this.isAutoFlipping) {
        this.stopAutoFlip();
      } else {
        this.startAutoFlip();
      }
    });

    topBar.append(backBtn, centerMeta, this.autoBtn);

    this.stageEl = createEl('div', 'mb-stage');
    this.pageHostEl = createEl('div', 'mb-page-host');
    this.stageEl.appendChild(this.pageHostEl);

    const nav = createEl('div', 'mb-nav');
    this.prevBtn = createEl('button', 'mb-nav-btn', '← Prev');
    this.prevBtn.type = 'button';
    this.prevBtn.addEventListener('click', () => this.goToPage(this.activeIndex - 1, true));

    this.dotsEl = createEl('div', 'mb-dots');
    this.pages.forEach((p, idx) => {
      const dot = createEl('button', 'mb-dot');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Page ${idx + 1}`);
      dot.addEventListener('click', () => this.goToPage(idx, true));
      this.dotsEl.appendChild(dot);
    });

    this.nextBtn = createEl('button', 'mb-nav-btn', 'Next →');
    this.nextBtn.type = 'button';
    this.nextBtn.addEventListener('click', () => this.goToPage(this.activeIndex + 1, true));

    nav.append(this.prevBtn, this.dotsEl, this.nextBtn);
    const shell = createEl('div', 'mb-shell');
    shell.append(topBar, this.stageEl, nav);
    const glitterCanvas = createEl('canvas', 'mb-glitter-canvas');
    glitterCanvas.setAttribute('aria-hidden', 'true');
    const fairyCanvas = createEl('canvas', 'mb-fairy-canvas');
    fairyCanvas.setAttribute('aria-hidden', 'true');
    this.overlayEl.append(shell, glitterCanvas, fairyCanvas);
    this.glitterBurst = new BookGlitterBurst({
      canvas: glitterCanvas,
      reducedMotion: this.reducedMotion,
    });
    this.fairyPuzzle = new FairyPuzzleOrchestrator({
      overlayCanvas: fairyCanvas,
      spriteDef: this.spriteManifest.fairy || {},
      reducedMotion: this.reducedMotion,
    });

    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let multiTouch = false;
    this.stageEl.addEventListener(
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
    this.stageEl.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length > 1) {
          multiTouch = true;
        }
      },
      { passive: true }
    );
    this.stageEl.addEventListener(
      'touchend',
      (e) => {
        if (multiTouch || !e.changedTouches.length) return;
        const elapsed = performance.now() - startTime;
        if (elapsed > 450) return;

        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          this.goToPage(this.activeIndex + (dx < 0 ? 1 : -1), true);
        }
      },
      { passive: true }
    );

    this.renderPage(0, 'none');
  }

  async resolveSrcForChapter(chapter) {
    if (!chapter) return '';
    const key = chapter.uploadId ? `upload:${chapter.uploadId}` : chapter.src;
    if (this.imageUrls.has(key)) return this.imageUrls.get(key);
    if (!chapter.uploadId && chapter.src) {
      this.imageUrls.set(key, chapter.src);
      return chapter.src;
    }
    if (typeof this.resolveImageUrl === 'function') {
      const url = await this.resolveImageUrl(chapter);
      if (url) this.imageUrls.set(key, url);
      return url || '';
    }
    return '';
  }

  buildSpiralEl(className = 'mb-spiral') {
    const spiral = createEl('div', className);
    spiral.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 8; i++) {
      spiral.appendChild(createEl('span', 'mb-ring'));
    }
    return spiral;
  }

  renderPhotoFrame(photoData, fallbackText = 'Memory', options = {}) {
    const frame = createEl('figure', 'mb-polaroid');
    const tape = createEl('span', 'mb-washi-tape');
    const inner = createEl('div', 'mb-polaroid-img-wrap');
    const heart = createEl('span', 'mb-polaroid-heart', '♡');
    frame.append(tape, inner, heart);

    const mb = (this.config && this.config.memoryBook) || {};
    const useFairyPuzzle =
      options.animatePuzzle &&
      mb.fairyEnabled !== false &&
      !this.reducedMotion &&
      this.fairyPuzzle;

    if (useFairyPuzzle) {
      const puzzleCanvas = createEl('canvas', 'mb-polaroid-puzzle');
      puzzleCanvas.setAttribute('role', 'img');
      puzzleCanvas.setAttribute('aria-label', fallbackText);
      inner.appendChild(puzzleCanvas);

      const token = options.token;
      const delayMs = options.delayMs || 0;
      if (photoData) {
        this.resolveSrcForChapter(photoData)
          .then((src) => {
            if (!src || !this.isOpen || token !== this.renderToken) return;
            const runReveal = () => {
              if (!this.isOpen || token !== this.renderToken) return;
              this.fairyPuzzle.revealPhoto({
                puzzleCanvas,
                imageSrc: src,
                pieceCount: resolvePuzzlePieceCount(mb.puzzlePieces, mb.fairyCount),
                fairyCount: normalizeFairyCount(mb.fairyCount),
                fairySpeed: normalizeFairySpeed(mb.fairySpeed),
                fairySize: Number(mb.fairySize) || 92,
                seed: (options.pageIndex || 0) + 1,
              });
            };
            const remainingMs =
              typeof options.settleAt === 'number'
                ? Math.max(0, options.settleAt - performance.now())
                : delayMs;
            if (remainingMs > 0) {
              this.fairyDelayTimer = window.setTimeout(runReveal, remainingMs);
            } else {
              runReveal();
            }
          })
          .catch(() => {});
      }
      return frame;
    }

    const img = createEl('img', 'mb-polaroid-img');
    img.alt = fallbackText;
    inner.appendChild(img);

    const token = options.token;
    if (photoData) {
      this.resolveSrcForChapter(photoData)
        .then((src) => {
          if (!src || (token !== undefined && token !== this.renderToken)) return;
          img.src = src;
        })
        .catch(() => {});
    }
    return frame;
  }

  clearTransitionTimers() {
    for (const timer of this.transitionTimers) {
      window.clearTimeout(timer);
    }
    this.transitionTimers.clear();
  }

  renderPage(index, direction = 'next', prevIndex = index) {
    if (!this.pageHostEl) return;
    const page = this.pages[index];
    if (!page) return;

    this.renderToken += 1;
    const activeToken = this.renderToken;
    this.clearTransitionTimers();
    if (this.fairyDelayTimer !== null) {
      window.clearTimeout(this.fairyDelayTimer);
      this.fairyDelayTimer = null;
    }
    if (this.fairyPuzzle) {
      this.fairyPuzzle.stop();
    }

    this.pageHostEl
      .querySelectorAll('.mb-book-card--leaving')
      .forEach((stale) => stale.remove());

    const prevCard = this.pageHostEl.querySelector('.mb-book-card:not(.mb-book-card--leaving)');
    const willFlip = Boolean(prevCard && !this.reducedMotion && direction !== 'none');
    const settleDelay = willFlip ? 820 : 90;
    const settleAt = performance.now() + settleDelay;

    const card = createEl('article', `mb-book-card mb-book-card--${page.type}`);

    if (page.type === 'cover') {
      card.append(
        this.buildSpiralEl('mb-spiral mb-spiral--left'),
        createEl('span', 'mb-corner mb-corner--tr'),
        createEl('span', 'mb-corner mb-corner--br'),
        createSvgMarkup(RIBBON_BOW_SVG),
        createSvgMarkup(LAVENDER_SPRIG_SVG),
        createSvgMarkup(BUTTERFLY_BADGE_SVG)
      );
      const paper = createEl('div', 'mb-torn-paper mb-torn-paper--cover');
      paper.append(
        createEl('span', 'mb-sparkle', '✦ ♡ ✦'),
        createEl('h2', 'mb-cover-title', page.title),
        createEl('span', 'mb-cover-line', '— ♡ —')
      );
      card.appendChild(paper);
      const openBtn = createEl('button', 'mb-inline-btn', 'Open Book →');
      openBtn.type = 'button';
      openBtn.addEventListener('click', () => this.goToPage(1, true));
      card.appendChild(openBtn);
    } else if (page.type === 'intro') {
      card.appendChild(this.buildSpiralEl('mb-spiral mb-spiral--center'));

      const leftPage = createEl('div', 'mb-spread-half mb-spread-half--left');
      leftPage.appendChild(createSvgMarkup(BUTTERFLY_BADGE_SVG));
      const quotePaper = createEl('div', 'mb-torn-paper mb-torn-paper--quote');
      quotePaper.append(
        createEl('p', 'mb-quote-text', page.quote),
        createEl('span', 'mb-heart-mark', '♡')
      );
      leftPage.append(quotePaper, createSvgMarkup(LAVENDER_SPRIG_SVG));

      const rightPage = createEl('div', 'mb-spread-half mb-spread-half--right');
      rightPage.append(
        this.renderPhotoFrame(page.featurePhoto, 'Featured Memory', {
          animatePuzzle: this.isOpen,
          token: activeToken,
          delayMs: settleDelay,
          settleAt,
          pageIndex: index,
        }),
        createSvgMarkup(FLOWER_SVG)
      );

      card.append(leftPage, rightPage);
    } else if (page.type === 'memory') {
      card.append(
        createEl('div', 'mb-paper-grid'),
        createEl('div', 'mb-torn-footer'),
        createSvgMarkup(BUTTERFLY_BADGE_SVG),
        createSvgMarkup(FLOWER_SVG)
      );

      const leftCol = createEl('div', 'mb-memory-copy');
      const tag = createEl('span', 'mb-memory-tag', page.memoryTag);
      const title = createEl('h3', 'mb-memory-title', page.title);
      const caption = createEl('p', 'mb-memory-caption', page.caption);
      leftCol.append(tag, title, caption);

      const labelText = typeof page.label === 'string' ? page.label.trim() : '';
      if (labelText) {
        leftCol.appendChild(createEl('p', 'mb-memory-label', labelText));
      }

      const dateText = typeof page.dateLabel === 'string' ? page.dateLabel.trim() : '';
      if (dateText) {
        leftCol.appendChild(createEl('p', 'mb-memory-date', `Date: ${dateText}`));
      }

      const rightCol = createEl('div', 'mb-memory-media');
      rightCol.appendChild(
        this.renderPhotoFrame(page, page.title, {
          animatePuzzle: this.isOpen,
          token: activeToken,
          delayMs: settleDelay,
          settleAt,
          pageIndex: index,
        })
      );

      card.append(leftCol, rightCol);
    } else if (page.type === 'closing') {
      card.append(
        createSvgMarkup(LAVENDER_SPRIG_SVG),
        createSvgMarkup(FLOWER_SVG),
        createSvgMarkup(BUTTERFLY_BADGE_SVG)
      );
      const crest = createEl('div', 'mb-torn-paper mb-torn-paper--closing');
      crest.append(
        createEl('h2', 'mb-closing-title', page.title),
        createEl('span', 'mb-heart-mark', '— ♡ —'),
        createEl('p', 'mb-closing-sub', page.subtitle)
      );
      const footerActions = createEl('div', 'mb-closing-actions');
      const replayBtn = createEl('button', 'mb-inline-btn', '↻ Read Again');
      replayBtn.type = 'button';
      replayBtn.addEventListener('click', () => this.goToPage(0, true));
      const asciiBtn = createEl('button', 'mb-pill-btn', 'Back to ASCII');
      asciiBtn.type = 'button';
      asciiBtn.addEventListener('click', () => this.close());
      footerActions.append(replayBtn, asciiBtn);
      card.append(crest, footerActions);
    }

    if (willFlip) {
      prevCard.classList.remove(
        'is-underneath',
        'is-underneath-out',
        'is-turning-in-prev',
        'is-turning-out-next'
      );
      prevCard.classList.add('mb-book-card--leaving');
      prevCard.setAttribute('aria-hidden', 'true');

      if (direction === 'next') {
        card.classList.add('is-underneath');
        prevCard.classList.add('is-turning-out-next');
      } else {
        prevCard.classList.add('is-underneath-out');
        card.classList.add('is-turning-in-prev');
      }

      if (this.glitterBurst && typeof prevCard.getBoundingClientRect === 'function') {
        const mb = (this.config && this.config.memoryBook) || {};
        this.glitterBurst.burstFromRect(prevCard.getBoundingClientRect(), {
          direction,
          page: this.pages[prevIndex] || page,
          particleCount: mb.glitterParticles,
        });
      }

      let prevTimer = null;
      const cleanupPrev = () => {
        if (prevTimer !== null) {
          window.clearTimeout(prevTimer);
          this.transitionTimers.delete(prevTimer);
          prevTimer = null;
        }
        if (prevCard.parentNode) prevCard.remove();
      };
      prevCard.addEventListener('animationend', cleanupPrev, { once: true });
      prevTimer = window.setTimeout(cleanupPrev, 950);
      this.transitionTimers.add(prevTimer);

      let cardTimer = null;
      const cleanupCardClasses = () => {
        if (cardTimer !== null) {
          window.clearTimeout(cardTimer);
          this.transitionTimers.delete(cardTimer);
          cardTimer = null;
        }
        card.classList.remove(
          'is-underneath',
          'is-underneath-out',
          'is-turning-in-prev',
          'is-turning-out-next'
        );
      };
      card.addEventListener('animationend', cleanupCardClasses, { once: true });
      cardTimer = window.setTimeout(cleanupCardClasses, 850);
      this.transitionTimers.add(cardTimer);

      this.pageHostEl.appendChild(card);
    } else {
      this.pageHostEl.innerHTML = '';
      this.pageHostEl.appendChild(card);
    }

    this.updateChrome(page, index);
  }

  updateChrome(page, index) {
    if (page.type === 'cover') this.counterEl.textContent = 'Cover';
    else if (page.type === 'intro') this.counterEl.textContent = 'Intro';
    else if (page.type === 'closing') this.counterEl.textContent = 'Closing';
    else this.counterEl.textContent = `${page.memoryTag} / ${String(this.chapters.length).padStart(2, '0')}`;

    const dots = this.dotsEl ? this.dotsEl.querySelectorAll('.mb-dot') : [];
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    if (this.prevBtn) this.prevBtn.disabled = index === 0;
    if (this.nextBtn) this.nextBtn.disabled = index === this.pages.length - 1;
  }

  setMusicState({ text, isPlaying = false, showNext = false } = {}) {
    if (!this.musicControlsEl || !this.musicLabelEl) return;
    if (text) {
      this.musicLabelEl.textContent = `♪ ${text}`;
      this.musicToggleBtn.textContent = isPlaying ? '♪ Pause' : '♪ Play';
      this.musicNextBtn.hidden = !showNext;
      this.musicControlsEl.hidden = false;
    } else {
      this.musicControlsEl.hidden = true;
    }
  }

  getPageWaitMs(page) {
    const mb = (this.config && this.config.memoryBook) || {};
    const baseMs = normalizeBookPageMs(mb.pageDurationMs);
    if (
      page &&
      (page.type === 'intro' || page.type === 'memory') &&
      mb.fairyEnabled !== false &&
      !this.reducedMotion &&
      this.fairyPuzzle
    ) {
      const pieces = resolvePuzzlePieceCount(mb.puzzlePieces, mb.fairyCount);
      const timing = this.fairyPuzzle.computeTiming(pieces, normalizeFairySpeed(mb.fairySpeed));
      const puzzleHoldMs = Math.round(timing.totalAnimSec * 1000) + 1350;
      return Math.max(baseMs, puzzleHoldMs);
    }
    return baseMs;
  }

  scheduleNextFlip() {
    if (this.flipTimer !== null) {
      window.clearTimeout(this.flipTimer);
      this.flipTimer = null;
    }
    if (!this.isAutoFlipping) return;
    if (this.activeIndex >= this.pages.length - 1) {
      this.stopAutoFlip();
      return;
    }
    const waitMs = this.getPageWaitMs(this.pages[this.activeIndex]);
    this.flipTimer = window.setTimeout(() => {
      if (!this.isAutoFlipping) return;
      if (this.activeIndex < this.pages.length - 1) {
        this.goToPage(this.activeIndex + 1, false);
        if (this.isAutoFlipping) {
          this.scheduleNextFlip();
        }
      } else {
        this.stopAutoFlip();
      }
    }, waitMs);
  }

  goToPage(nextIdx, userInitiated = false) {
    const clamped = Math.max(0, Math.min(this.pages.length - 1, nextIdx));
    if (clamped === this.activeIndex && this.pageHostEl.children.length) return;
    const prevIndex = this.activeIndex;
    const direction = clamped < prevIndex ? 'prev' : 'next';
    this.activeIndex = clamped;
    this.renderPage(clamped, direction, prevIndex);

    if (clamped >= this.pages.length - 1) {
      this.stopAutoFlip();
    } else if (userInitiated && this.isAutoFlipping) {
      this.scheduleNextFlip();
    }
  }

  startAutoFlip() {
    this.stopAutoFlip();
    if (this.reducedMotion || this.activeIndex >= this.pages.length - 1) {
      return;
    }
    this.isAutoFlipping = true;
    this.autoBtn.textContent = 'Pause Flip';
    this.autoBtn.setAttribute('aria-pressed', 'true');
    this.scheduleNextFlip();
  }

  stopAutoFlip() {
    this.isAutoFlipping = false;
    if (this.autoBtn) {
      this.autoBtn.textContent = 'Auto Flip';
      this.autoBtn.setAttribute('aria-pressed', 'false');
    }
    if (this.flipTimer !== null) {
      window.clearTimeout(this.flipTimer);
      this.flipTimer = null;
    }
  }

  open() {
    if (!this.overlayEl || this.isOpen) return;
    this.isOpen = true;
    this.activeIndex = 0;
    this.renderPage(0, 'none');
    this.overlayEl.hidden = false;
    requestAnimationFrame(() => {
      this.overlayEl.classList.add('is-open');
    });

    const mb = (this.config && this.config.memoryBook) || {};
    if (mb.autoPlayPages !== false && !this.reducedMotion) {
      this.startAutoFlip();
    } else {
      this.stopAutoFlip();
    }
  }

  triggerDropGlitter() {
    if (!this.isOpen || this.reducedMotion || !this.glitterBurst || !this.pageHostEl) return;
    const mb = (this.config && this.config.memoryBook) || {};
    const configured = Number.isFinite(Number(mb.glitterParticles))
      ? Number(mb.glitterParticles)
      : 1800;
    if (configured <= 0) return;

    const card =
      this.pageHostEl.querySelector('.mb-book-card:not(.mb-book-card--leaving)') ||
      this.pageHostEl;
    const rect = card.getBoundingClientRect();
    const dropCount = Math.min(420, Math.max(120, Math.round(configured * 0.22)));
    this.glitterBurst.burstFromRect(rect, {
      direction: 'next',
      page: this.pages[this.activeIndex] || null,
      particleCount: dropCount,
    });
  }

  close() {
    if (!this.overlayEl || !this.isOpen) return;
    this.isOpen = false;
    this.renderToken += 1;
    this.stopAutoFlip();
    this.clearTransitionTimers();
    if (this.fairyDelayTimer !== null) {
      window.clearTimeout(this.fairyDelayTimer);
      this.fairyDelayTimer = null;
    }
    if (this.pageHostEl) {
      this.pageHostEl
        .querySelectorAll('.mb-book-card--leaving')
        .forEach((stale) => stale.remove());
      this.pageHostEl.querySelectorAll('.mb-book-card').forEach((card) => {
        card.classList.remove(
          'is-underneath',
          'is-underneath-out',
          'is-turning-in-prev',
          'is-turning-out-next'
        );
      });
    }
    if (this.fairyPuzzle) {
      this.fairyPuzzle.stop();
    }
    if (this.glitterBurst) {
      this.glitterBurst.clear();
    }
    this.overlayEl.classList.remove('is-open');
    this.overlayEl.hidden = true;
    this.onClose();
  }
}
