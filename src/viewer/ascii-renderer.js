(function (global) {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function resolveCharset(cfg) {
    return cfg && typeof cfg.charset === 'string' && cfg.charset.length >= 2 ? cfg.charset : ' .';
  }

  function resolveDurationMs(raw, fallback) {
    if (raw === undefined || raw === null || raw === '') return fallback;
    const num = Number(raw);
    return Number.isFinite(num) ? num : fallback;
  }

  function sampleGradientStops(stops, t) {
    if (!stops || stops.length === 0) return [255, 255, 255];
    if (stops.length === 1) return stops[0];
    const scaled = clamp(t, 0, 1) * (stops.length - 1);
    const idx = Math.min(Math.floor(scaled), stops.length - 2);
    const localT = scaled - idx;
    const c0 = stops[idx];
    const c1 = stops[idx + 1];
    return [
      lerp(c0[0], c1[0], localT),
      lerp(c0[1], c1[1], localT),
      lerp(c0[2], c1[2], localT),
    ];
  }

  class AsciiPortraitRenderer {
    constructor(canvas, options, hooks = {}) {
      this.displayCanvas = canvas;
      this.useOffscreenSurface = Boolean(hooks.useOffscreenSurface);
      this.onFrame = typeof hooks.onFrame === 'function' ? hooks.onFrame : null;
      this.onResize = typeof hooks.onResize === 'function' ? hooks.onResize : null;

      this.canvas = this.useOffscreenSurface ? document.createElement('canvas') : canvas;
      this.ctx = this.canvas.getContext('2d');
      this.options = options;
      this.cells = [];
      this.cellCache = new Map();
      this.activeKey = null;
      this.activeImage = null;
      this.activeStops = null;

      this.cols = 0;
      this.rows = 0;
      this.cellWidth = 0;
      this.cellHeight = 0;
      this.cssWidth = 0;
      this.cssHeight = 0;

      this.rafId = null;
      this.revealStart = null;
      this.revealComplete = false;
      this.reducedMotion = false;

      this.morphStart = null;
      this.isMorphing = false;
      this.morphParticles = [];
      this.targetCells = [];

      this.activePhotoBox = null;
      this.photoMix = 0;
      this.targetPhotoMix = 0;
      this.revealTimerId = null;
      this.lastTickTime = null;

      this.computeStageDimensions();
    }

    computeStageDimensions() {
      const cfg = this.options.ascii;
      const hostEl = this.displayCanvas || this.canvas;
      const parentWidth = hostEl.parentElement ? hostEl.parentElement.clientWidth : 0;
      const isDesktop = window.innerWidth > 860;

      const stageEl = hostEl.closest ? hostEl.closest('.stage') : null;
      const desktopBudget = stageEl
        ? Math.max(280, stageEl.clientWidth - 540)
        : window.innerWidth * 0.48;

      const availableW = isDesktop
        ? Math.min(desktopBudget, 600)
        : parentWidth > 0
          ? Math.min(parentWidth, window.innerWidth - 32)
          : Math.min(window.innerWidth * 0.92, 600);

      const maxH = isDesktop
        ? Math.max(300, Math.min(window.innerHeight * 0.72, 580))
        : Math.max(240, Math.min(window.innerHeight * 0.44, 380));

      const stagePx = Math.round(Math.min(availableW, maxH));

      const cols = clamp(
        Math.round(lerp(cfg.minColumns, cfg.maxColumns, clamp((stagePx - 300) / 380, 0, 1))),
        cfg.minColumns,
        cfg.maxColumns
      );
      const rows = Math.max(16, Math.round(cols * cfg.charAspectRatio));

      const cellWidth = stagePx / cols;
      const cellHeight = stagePx / rows;

      this.cols = cols;
      this.rows = rows;
      this.cellWidth = cellWidth;
      this.cellHeight = cellHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cssWidth = stagePx;
      this.cssHeight = stagePx;

      this.canvas.width = Math.round(stagePx * dpr);
      this.canvas.height = Math.round(stagePx * dpr);
      if (!this.useOffscreenSurface) {
        this.canvas.style.width = `${stagePx}px`;
        this.canvas.style.height = `${stagePx}px`;
      } else if (this.onResize) {
        this.onResize(stagePx, stagePx, dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    buildCellsForImage(cacheKey, image, gradientStops) {
      if (cacheKey && this.cellCache.has(cacheKey)) {
        return this.cellCache.get(cacheKey);
      }

      const cfg = this.options.ascii || {};
      const charset = resolveCharset(cfg);
      const imgW = image.naturalWidth || image.width;
      const imgH = image.naturalHeight || image.height;

      const stageLogicalH = this.rows / cfg.charAspectRatio;
      const scale = Math.min(this.cols / imgW, stageLogicalH / imgH);
      const drawCols = Math.max(4, Math.round(imgW * scale));
      const drawRows = Math.max(4, Math.round(imgH * scale * cfg.charAspectRatio));
      const offsetCol = Math.floor((this.cols - drawCols) / 2);
      const offsetRow = Math.floor((this.rows - drawRows) / 2);

      const photoBox = {
        x: offsetCol * this.cellWidth,
        y: offsetRow * this.cellHeight,
        w: drawCols * this.cellWidth,
        h: drawRows * this.cellHeight,
      };

      const offscreen = document.createElement('canvas');
      offscreen.width = drawCols;
      offscreen.height = drawRows;
      const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      offCtx.drawImage(image, 0, 0, drawCols, drawRows);

      const pixels = offCtx.getImageData(0, 0, drawCols, drawRows).data;
      const stops =
        gradientStops && gradientStops.length ? gradientStops : cfg.gradientTint.stops;

      const cells = [];

      for (let y = 0; y < drawRows; y++) {
        const ny = drawRows > 1 ? y / (drawRows - 1) : 0.5;
        for (let x = 0; x < drawCols; x++) {
          const nx = drawCols > 1 ? x / (drawCols - 1) : 0.5;
          const idx = (y * drawCols + x) * 4;

          const rawR = pixels[idx];
          const rawG = pixels[idx + 1];
          const rawB = pixels[idx + 2];

          let lum = (0.299 * rawR + 0.587 * rawG + 0.114 * rawB) / 255;
          lum = (lum - 0.5) * cfg.contrast + 0.5;
          lum *= cfg.brightness;

          const dx = (nx - 0.5) * 2;
          const dy = (ny - 0.5) * 2;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const vignette = 1 - smoothstep(0.6, 1.16, dist) * cfg.vignetteStrength;
          lum = clamp(lum * vignette, 0, 1);

          if (lum < cfg.minLuminanceThreshold) continue;

          const charIndex = Math.min(
            charset.length - 1,
            Math.max(1, Math.floor(lum * (charset.length - 1)))
          );
          if (charset[charIndex] === ' ') continue;

          const rawLum255 = 0.299 * rawR + 0.587 * rawG + 0.114 * rawB;
          const sat = cfg.colorSaturationBoost;
          let r = clamp(rawLum255 + (rawR - rawLum255) * sat, 0, 255);
          let g = clamp(rawLum255 + (rawG - rawLum255) * sat, 0, 255);
          let b = clamp(rawLum255 + (rawB - rawLum255) * sat, 0, 255);

          if (cfg.gradientTint && cfg.gradientTint.enabled) {
            const gradT = nx * 0.55 + ny * 0.45;
            const [gr, gg, gb] = sampleGradientStops(stops, gradT);
            const gradLum = Math.max(1, 0.299 * gr + 0.587 * gg + 0.114 * gb);
            const scaleLum = (lum * 255) / gradLum;
            const t = cfg.gradientTint.strength;

            r = clamp(lerp(r * vignette, gr * scaleLum, t), 0, 255);
            g = clamp(lerp(g * vignette, gg * scaleLum, t), 0, 255);
            b = clamp(lerp(b * vignette, gb * scaleLum, t), 0, 255);
          }

          const gridX = offsetCol + x;
          const gridY = offsetRow + y;
          const radialNorm = clamp(dist / 1.414, 0, 1);
          const hash = Math.sin(gridX * 12.9898 + gridY * 78.233) * 43758.5453;
          const jitter = (hash - Math.floor(hash)) * 0.14;
          const delayRatio = clamp(radialNorm * 0.42 + ny * 0.22 + jitter, 0, 0.72);

          cells.push({
            px: (gridX + 0.5) * this.cellWidth,
            py: (gridY + 0.5) * this.cellHeight,
            charIndex,
            r: Math.round(r),
            g: Math.round(g),
            b: Math.round(b),
            delayRatio,
          });
        }
      }

      const entry = { cells, photoBox };
      if (cacheKey) {
        this.cellCache.set(cacheKey, entry);
      }
      return entry;
    }

    cancelPhotoReveal() {
      if (this.revealTimerId !== null) {
        clearTimeout(this.revealTimerId);
        this.revealTimerId = null;
      }
    }

    startPhotoFade() {
      this.targetPhotoMix = 1;
      const revealCfg = this.options.photoReveal || {};
      const fadeMs = Number(revealCfg.fadeDurationMs ?? 600);
      if (this.reducedMotion || fadeMs <= 0) {
        this.photoMix = 1;
        this.drawFrame(1, 1);
        return;
      }
      this.ensureLoop();
    }

    schedulePhotoReveal() {
      this.cancelPhotoReveal();
      const revealCfg = this.options.photoReveal || {};
      if (revealCfg.enabled === false) {
        this.targetPhotoMix = 0;
        return;
      }
      const delayMs = Math.max(0, Number(revealCfg.delayMs ?? 2000));
      if (delayMs === 0) {
        this.startPhotoFade();
        return;
      }
      this.revealTimerId = setTimeout(() => {
        this.revealTimerId = null;
        this.startPhotoFade();
      }, delayMs);
    }

    setInitialImage(cacheKey, image, gradientStops, reducedMotion) {
      this.reducedMotion = Boolean(reducedMotion);
      this.cancelPhotoReveal();
      this.photoMix = 0;
      this.targetPhotoMix = 0;

      this.activeKey = cacheKey;
      this.activeImage = image;
      this.activeStops = gradientStops;
      const built = this.buildCellsForImage(cacheKey, image, gradientStops);
      this.cells = built.cells;
      this.activePhotoBox = built.photoBox;
      this.targetCells = this.cells;
      this.isMorphing = false;
      this.morphParticles = [];

      if (this.reducedMotion) {
        this.revealComplete = true;
        this.drawFrame(1, 1);
        this.schedulePhotoReveal();
      } else {
        this.revealStart = performance.now();
        this.revealComplete = false;
        this.ensureLoop();
      }
    }

    snapshotCurrentCells(now) {
      if (!this.isMorphing || !this.morphParticles.length) {
        return this.cells;
      }

      const rawMorphDur = this.options.morph && this.options.morph.durationMs;
      const morphDur = resolveDurationMs(rawMorphDur, 900);
      const morphProgress =
        morphDur <= 0 ? 1 : clamp((now - this.morphStart) / morphDur, 0, 1);
      const swirlPx = (this.options.morph && this.options.morph.swirlPx) ?? 28;
      const snapshot = [];

      for (let i = 0; i < this.morphParticles.length; i++) {
        const p = this.morphParticles[i];
        const denom = Math.max(0.01, 1 - p.delay);
        const t = clamp((morphProgress - p.delay) / denom, 0, 1);
        const eased = easeInOutCubic(t);
        const arc = Math.sin(t * Math.PI) * swirlPx * p.swirlSign;
        snapshot.push({
          px: lerp(p.fromX, p.toX, eased) + p.swirlX * arc,
          py: lerp(p.fromY, p.toY, eased) + p.swirlY * arc,
          charIndex: Math.round(lerp(p.fromChar, p.toChar, eased)),
          r: Math.round(lerp(p.fromR, p.toR, eased)),
          g: Math.round(lerp(p.fromG, p.toG, eased)),
          b: Math.round(lerp(p.fromB, p.toB, eased)),
          delayRatio: 0,
        });
      }
      return snapshot;
    }

    transitionTo(cacheKey, image, gradientStops, reducedMotion) {
      this.reducedMotion = Boolean(reducedMotion);
      this.cancelPhotoReveal();
      this.photoMix = 0;
      this.targetPhotoMix = 0;

      const built = this.buildCellsForImage(cacheKey, image, gradientStops);
      const nextCells = built.cells;

      this.activeKey = cacheKey;
      this.activeImage = image;
      this.activeStops = gradientStops;
      this.activePhotoBox = built.photoBox;
      this.revealComplete = true;

      const morphDur = resolveDurationMs(
        this.options.morph && this.options.morph.durationMs,
        900
      );
      if (this.reducedMotion || !this.cells.length || !nextCells.length || morphDur <= 0) {
        this.cells = nextCells;
        this.targetCells = nextCells;
        this.isMorphing = false;
        this.morphParticles = [];
        this.drawFrame(1, 1);
        this.schedulePhotoReveal();
        return;
      }

      const now = performance.now();
      const sourceCells = this.snapshotCurrentCells(now);
      const srcLen = sourceCells.length;
      const dstLen = nextCells.length;
      const count = Math.max(srcLen, dstLen);
      const particles = new Array(count);

      for (let i = 0; i < count; i++) {
        const src = sourceCells[Math.min(srcLen - 1, Math.floor((i / count) * srcLen))];
        const dst = nextCells[Math.min(dstLen - 1, Math.floor((i / count) * dstLen))];

        const dx = dst.px - src.px;
        const dy = dst.py - src.py;
        const len = Math.hypot(dx, dy) || 1;
        const perpX = -dy / len;
        const perpY = dx / len;
        const hash = Math.sin(i * 12.9898 + src.px * 0.13) * 43758.5453;
        const rand = hash - Math.floor(hash);

        particles[i] = {
          fromX: src.px,
          fromY: src.py,
          toX: dst.px,
          toY: dst.py,
          swirlX: perpX,
          swirlY: perpY,
          swirlSign: (rand - 0.5) * 2,
          fromChar: src.charIndex,
          toChar: dst.charIndex,
          fromR: src.r,
          fromG: src.g,
          fromB: src.b,
          toR: dst.r,
          toG: dst.g,
          toB: dst.b,
          delay: rand * 0.22,
        };
      }

      this.targetCells = nextCells;
      this.morphParticles = particles;
      this.morphStart = now;
      this.isMorphing = true;
      this.ensureLoop();
    }

    drawActualPhoto(alpha) {
      if (!this.activeImage || !this.activePhotoBox || alpha <= 0.005) return;
      const ctx = this.ctx;
      const box = this.activePhotoBox;
      const radius = 10;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(box.x, box.y, box.w, box.h, radius);
      } else {
        ctx.rect(box.x, box.y, box.w, box.h);
      }
      ctx.clip();
      ctx.drawImage(this.activeImage, box.x, box.y, box.w, box.h);
      ctx.restore();
    }

    drawFrame(revealProgress, morphProgress) {
      const ctx = this.ctx;
      const cfg = this.options.ascii || {};
      const charset = resolveCharset(cfg);
      const maxCharIdx = charset.length - 1;

      ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);

      const photoAlpha = easeInOutCubic(this.photoMix);
      if (photoAlpha > 0.01) {
        this.drawActualPhoto(photoAlpha);
      }

      const asciiOpacity = 1 - photoAlpha;
      if (asciiOpacity <= 0.02) {
        if (this.onFrame) this.onFrame(this.canvas);
        return;
      }

      const baseFontSize = Math.max(6, this.cellHeight * 0.9);
      ctx.font = `500 ${baseFontSize.toFixed(2)}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (this.isMorphing && this.morphParticles.length) {
        const swirlPx = (this.options.morph && this.options.morph.swirlPx) ?? 32;
        for (let i = 0; i < this.morphParticles.length; i++) {
          const p = this.morphParticles[i];
          const denom = Math.max(0.01, 1 - p.delay);
          const t = clamp((morphProgress - p.delay) / denom, 0, 1);
          const eased = easeInOutCubic(t);
          const arc = Math.sin(t * Math.PI) * swirlPx * p.swirlSign;

          const px = lerp(p.fromX, p.toX, eased) + p.swirlX * arc;
          const py = lerp(p.fromY, p.toY, eased) + p.swirlY * arc;
          const charIdx = clamp(Math.round(lerp(p.fromChar, p.toChar, eased)), 1, maxCharIdx);
          const r = Math.round(lerp(p.fromR, p.toR, eased));
          const g = Math.round(lerp(p.fromG, p.toG, eased));
          const b = Math.round(lerp(p.fromB, p.toB, eased));

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${asciiOpacity.toFixed(3)})`;
          ctx.fillText(charset[charIdx] || '.', px, py);
        }
        if (this.onFrame) this.onFrame(this.canvas);
        return;
      }

      for (let i = 0; i < this.cells.length; i++) {
        const cell = this.cells[i];
        const localWindow = 1 - cell.delayRatio;
        const localProgress =
          revealProgress >= 1
            ? 1
            : clamp((revealProgress - cell.delayRatio) / Math.max(0.18, localWindow), 0, 1);

        if (localProgress <= 0) continue;

        const eased = easeOutCubic(localProgress);
        const charIdx = clamp(
          eased > 0.85
            ? cell.charIndex
            : Math.max(1, Math.round(lerp(1, cell.charIndex, eased))),
          1,
          maxCharIdx
        );

        ctx.fillStyle = `rgba(${cell.r}, ${cell.g}, ${cell.b}, ${(eased * asciiOpacity).toFixed(3)})`;
        ctx.fillText(charset[charIdx] || '.', cell.px, cell.py);
      }

      if (this.onFrame) this.onFrame(this.canvas);
    }

    ensureLoop() {
      if (this.rafId !== null) return;
      this.lastTickTime = performance.now();

      const tick = (now) => {
        const dtMs = Math.min(50, Math.max(0, now - (this.lastTickTime || now)));
        this.lastTickTime = now;

        const fadeMs = Math.max(1, Number((this.options.photoReveal && this.options.photoReveal.fadeDurationMs) ?? 600));
        if (Math.abs(this.photoMix - this.targetPhotoMix) > 0.002) {
          const step = dtMs / fadeMs;
          if (this.photoMix < this.targetPhotoMix) {
            this.photoMix = Math.min(this.targetPhotoMix, this.photoMix + step);
          } else {
            this.photoMix = Math.max(this.targetPhotoMix, this.photoMix - step);
          }
        } else {
          this.photoMix = this.targetPhotoMix;
        }

        let revealProgress = 1;
        if (!this.revealComplete && !this.reducedMotion && this.revealStart !== null) {
          const duration = resolveDurationMs(
            this.options.animation && this.options.animation.revealDurationMs,
            1200
          );
          revealProgress = duration <= 0 ? 1 : clamp((now - this.revealStart) / duration, 0, 1);
          if (revealProgress >= 1) {
            this.revealComplete = true;
            this.schedulePhotoReveal();
          }
        }

        let morphProgress = 1;
        if (this.isMorphing && this.morphStart !== null) {
          const morphDuration = resolveDurationMs(
            this.options.morph && this.options.morph.durationMs,
            900
          );
          morphProgress =
            morphDuration <= 0 ? 1 : clamp((now - this.morphStart) / morphDuration, 0, 1);
          if (morphProgress >= 1) {
            this.isMorphing = false;
            this.cells = this.targetCells;
            this.morphParticles = [];
            this.schedulePhotoReveal();
          }
        }

        this.drawFrame(revealProgress, morphProgress);

        const isBlending = Math.abs(this.photoMix - this.targetPhotoMix) > 0.002;
        if (!this.revealComplete || this.isMorphing || isBlending) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
          this.lastTickTime = null;
        }
      };

      this.rafId = requestAnimationFrame(tick);
    }

    handleResize() {
      this.cellCache.clear();
      this.computeStageDimensions();
      if (this.activeImage) {
        const wasMorphing = this.isMorphing;
        this.isMorphing = false;
        this.morphParticles = [];
        const built = this.buildCellsForImage(this.activeKey, this.activeImage, this.activeStops);
        this.cells = built.cells;
        this.activePhotoBox = built.photoBox;
        this.targetCells = this.cells;
        this.drawFrame(this.revealComplete ? 1 : 0, 1);
        if (wasMorphing) {
          this.schedulePhotoReveal();
        }
      }
    }
  }

  global.AsciiPortraitRenderer = AsciiPortraitRenderer;
})(window);
