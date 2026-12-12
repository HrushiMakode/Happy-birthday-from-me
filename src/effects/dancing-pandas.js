const RED_HEART_COLORS = ['#ff2e4c', '#ff4d6d', '#e61938', '#ff6b81'];

const DEFAULT_SPRITE_PRESETS = {
  dancing_panda: {
    src: '/user-data/sprite_sheet/dancing_panda/Dancing%20Panda%20Animation%20Sprite%20Sheet.png',
    cols: 6,
    rows: 4,
    totalFrames: 24,
    glowInner: 'rgba(255, 224, 210, 0.22)',
    glowOuter: 'rgba(189, 178, 255, 0.08)',
  },
  purple_butterfly: {
    src: '/user-data/sprite_sheet/purple_butterfly/Realistic%20Purple%20Butterfly%20Flapping%20Sprite%20Sheet.png',
    cols: 6,
    rows: 4,
    totalFrames: 24,
    glowInner: 'rgba(189, 178, 255, 0.26)',
    glowOuter: 'rgba(255, 166, 193, 0.09)',
  },
};

export function computeResponsiveBaseSize(viewportWidth, configuredSize = 96) {
  const width = Math.max(320, Number(viewportWidth) || 1200);
  const scale = Math.min(1.22, Math.max(0.48, width / 1200));
  return Math.round((Number(configuredSize) || 96) * scale);
}

export function computeViewportBounds(viewportWidth, viewportHeight, spriteSize = 96) {
  const w = Math.max(320, Number(viewportWidth) || 1280);
  const h = Math.max(240, Number(viewportHeight) || 720);
  const half = Math.max(18, (Number(spriteSize) || 96) * 0.5);

  const padX = Math.max(16, Math.round(w * 0.02));
  const padTop = h < 600 ? 64 : 78;
  const padBottom = Math.max(18, Math.round(h * 0.025));

  const minX = half + padX;
  const maxX = Math.max(minX, w - half - padX);
  const minY = half + padTop;
  const maxY = Math.max(minY, h - half - padBottom);

  return { minX, maxX, minY, maxY, padX, padTop, padBottom };
}

export function getSpriteFrameRect(frameIndex, options = {}) {
  const cols = Math.max(1, Number(options.cols) || 6);
  const rows = Math.max(1, Number(options.rows) || 4);
  const totalFrames = Math.max(1, Number(options.totalFrames) || 24);

  const idx = ((Math.floor(frameIndex) % totalFrames) + totalFrames) % totalFrames;
  const col = idx % cols;
  const row = Math.floor(idx / cols);

  if (options.imageWidth && options.imageHeight) {
    const left = Math.round((col * options.imageWidth) / cols);
    const top = Math.round((row * options.imageHeight) / rows);
    const right = Math.round(((col + 1) * options.imageWidth) / cols);
    const bottom = Math.round(((row + 1) * options.imageHeight) / rows);
    return {
      frameIndex: idx,
      sx: left,
      sy: top,
      sw: right - left,
      sh: bottom - top,
    };
  }

  const frameWidth = Number(options.frameWidth) || 256;
  const frameHeight = Number(options.frameHeight) || 256;
  return {
    frameIndex: idx,
    sx: col * frameWidth,
    sy: row * frameHeight,
    sw: frameWidth,
    sh: frameHeight,
  };
}

export class DancingPandasController {
  constructor({
    canvas,
    anchorElement = null,
    config = {},
    spriteManifest = {},
    reducedMotion = false,
  }) {
    this.canvas = canvas;
    this.anchorElement = anchorElement;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.reducedMotion = Boolean(reducedMotion);
    this.spriteManifest = spriteManifest || {};

    const preset = ['both', 'dancing_panda', 'purple_butterfly'].includes(config.spritePreset)
      ? config.spritePreset
      : 'both';
    const roamArea = config.roamArea === 'portrait' ? 'portrait' : 'viewport';

    this.config = {
      enabled: config.enabled !== false,
      spritePreset: preset,
      roamArea,
      spriteSrc: config.spriteSrc || DEFAULT_SPRITE_PRESETS.dancing_panda.src,
      cols: Number(config.cols) || 6,
      rows: Number(config.rows) || 4,
      totalFrames: Number(config.totalFrames) || 24,
      fps: Math.max(1, Number(config.fps) || 12),
      count: Math.min(12, Math.max(1, Number(config.count) || 4)),
      size: Math.max(36, Number(config.size) || 96),
      speed: Math.max(0, Number.isFinite(Number(config.speed)) ? Number(config.speed) : 55),
    };

    this.sprites = new Map();
    this.dancers = [];
    this.heartTrail = [];
    this.rafId = null;
    this.running = false;
    this.lastTime = null;
    this.width = 0;
    this.height = 0;
    this.modeToken = 0;
    this.resizeHandler = () => this.resize();

    if (this.canvas && typeof window !== 'undefined') {
      this.resize();
      window.addEventListener('resize', this.resizeHandler);
    }
  }

  getActiveSpriteKeys() {
    if (this.config.spritePreset === 'both') {
      return ['dancing_panda', 'purple_butterfly'];
    }
    return [this.config.spritePreset];
  }

  getSpriteDefinition(key) {
    const fromManifest = this.spriteManifest[key] || {};
    const fromDefault = DEFAULT_SPRITE_PRESETS[key] || DEFAULT_SPRITE_PRESETS.dancing_panda;
    return {
      key,
      src: fromManifest.src || fromDefault.src || this.config.spriteSrc,
      cols: Number(fromManifest.cols) || fromDefault.cols || this.config.cols,
      rows: Number(fromManifest.rows) || fromDefault.rows || this.config.rows,
      totalFrames:
        Number(fromManifest.totalFrames) || fromDefault.totalFrames || this.config.totalFrames,
      glowInner: fromDefault.glowInner,
      glowOuter: fromDefault.glowOuter,
    };
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.dancers.length) {
      const responsiveBase = computeResponsiveBaseSize(w, this.config.size);
      const box = this.getAnchorBox();
      for (const d of this.dancers) {
        d.size = Math.round(responsiveBase * (d.scale || 1));
        const bounds = this.getRoamingBounds(w, h, d.size, box);
        d.x = Math.min(bounds.maxX, Math.max(bounds.minX, d.x));
        d.y = Math.min(bounds.maxY, Math.max(bounds.minY, d.y));
      }
    }
  }

  getRoamingBounds(w, h, spriteSize, box) {
    const isBookStage = Boolean(
      this.anchorElement &&
        this.anchorElement.classList &&
        this.anchorElement.classList.contains('mb-stage')
    );
    const vp = computeViewportBounds(w, h, spriteSize);
    if (this.config.roamArea !== 'portrait') {
      const half = Math.max(18, (Number(spriteSize) || 96) * 0.5);
      const minY = isBookStage ? Math.min(vp.maxY, half + 12) : vp.minY;
      return {
        ...vp,
        minY,
        maxY: Math.max(minY, vp.maxY),
        safeRx: Math.max(36, box.halfW * 0.65),
        safeRy: Math.max(36, box.halfH * 0.65),
      };
    }

    const half = Math.max(18, (Number(spriteSize) || 96) * 0.5);
    const outerPadX = Math.max(36, spriteSize * 0.55);
    const outerPadY = Math.max(30, spriteSize * 0.48);
    const topGuard = isBookStage ? 12 : 76;
    const minX = Math.max(half + 8, box.cx - box.halfW - outerPadX);
    const maxX = Math.min(w - half - 8, box.cx + box.halfW + outerPadX);
    const minY = Math.max(half + topGuard, box.cy - box.halfH - outerPadY);
    const maxY = Math.min(h - half - 10, box.cy + box.halfH + outerPadY);

    return {
      minX,
      maxX: Math.max(minX, maxX),
      minY,
      maxY: Math.max(minY, maxY),
      safeRx: Math.max(36, box.halfW * 0.72),
      safeRy: Math.max(36, box.halfH * 0.72),
    };
  }

  getAnchorBox() {
    const w = this.width || window.innerWidth || 1280;
    const h = this.height || window.innerHeight || 720;

    if (this.anchorElement && typeof this.anchorElement.getBoundingClientRect === 'function') {
      const rect = this.anchorElement.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        return {
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
          halfW: rect.width / 2,
          halfH: rect.height / 2,
        };
      }
    }

    return {
      cx: w * 0.62,
      cy: h * 0.5,
      halfW: Math.min(280, w * 0.25),
      halfH: Math.min(280, h * 0.3),
    };
  }

  spawnDancers() {
    const w = this.width || window.innerWidth || 1280;
    const h = this.height || window.innerHeight || 720;
    const count = this.config.count;
    const baseSize = computeResponsiveBaseSize(w, this.config.size);
    const baseSpeed = this.reducedMotion ? 0 : this.config.speed;
    const box = this.getAnchorBox();
    const activeKeys = this.getActiveSpriteKeys();

    this.dancers = [];
    this.heartTrail = [];

    for (let i = 0; i < count; i++) {
      const spriteKey = activeKeys[i % activeKeys.length];
      const def = this.getSpriteDefinition(spriteKey);
      const scale = 0.84 + ((i * 37) % 28) / 100;
      const drawSize = Math.round(baseSize * scale);
      const bounds = this.getRoamingBounds(w, h, drawSize, box);

      let x;
      let y;
      let moveAngle;
      if (this.config.roamArea === 'portrait') {
        const ringAngle = (Math.PI * 2 * i) / count + 0.45;
        const orbitRx = box.halfW + drawSize * 0.22;
        const orbitRy = box.halfH + drawSize * 0.16;
        x = Math.min(bounds.maxX, Math.max(bounds.minX, box.cx + Math.cos(ringAngle) * orbitRx));
        y = Math.min(bounds.maxY, Math.max(bounds.minY, box.cy + Math.sin(ringAngle) * orbitRy));
        moveAngle = ringAngle + Math.PI * 0.55 + (Math.random() - 0.5) * 0.4;
      } else {
        // Distribute initial spawns across the padded viewport while nudging clear of portrait center
        const fracX = count === 1 ? 0.25 : (i + 0.5) / count;
        const fracY = ((i * 0.61803398875) % 1 + 0.12) % 1;
        x = bounds.minX + (bounds.maxX - bounds.minX) * fracX;
        y = bounds.minY + (bounds.maxY - bounds.minY) * fracY;

        const dx = x - box.cx;
        const dy = y - box.cy;
        const norm = Math.hypot(dx / bounds.safeRx, dy / bounds.safeRy);
        if (norm < 1) {
          const angle = norm > 0.001 ? Math.atan2(dy, dx) : (Math.PI * 2 * i) / count;
          x = Math.min(bounds.maxX, Math.max(bounds.minX, box.cx + Math.cos(angle) * bounds.safeRx * 1.1));
          y = Math.min(bounds.maxY, Math.max(bounds.minY, box.cy + Math.sin(angle) * bounds.safeRy * 1.1));
        }
        moveAngle = ((Math.PI * 2 * i) / count) + 0.48 + (Math.random() - 0.5) * 0.4;
      }

      const speed = baseSpeed * (0.85 + Math.random() * 0.35);

      this.dancers.push({
        spriteKey,
        x,
        y,
        vx: Math.cos(moveAngle) * speed,
        vy: Math.sin(moveAngle) * speed,
        scale,
        size: drawSize,
        frameFloat: (i * 5.7) % def.totalFrames,
        hopPhase: i * 1.4,
        trailTimer: (i * 0.05) % 0.16,
      });
    }
  }

  async loadSprites() {
    const keys = this.getActiveSpriteKeys();
    const promises = keys.map((key) => {
      const existing = this.sprites.get(key);
      if (existing && existing.loaded) {
        return Promise.resolve(existing);
      }
      const def = this.getSpriteDefinition(key);
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const loadedEntry = { ...def, image: img, loaded: true };
          this.sprites.set(key, loadedEntry);
          resolve(loadedEntry);
        };
        img.onerror = () => reject(new Error(`Unable to load sprite sheet at ${def.src}`));
        img.src = def.src;
      });
    });

    await Promise.allSettled(promises);
    return Array.from(this.sprites.values()).some((s) => s.loaded);
  }

  emitHeartForDancer(d) {
    if (this.reducedMotion) return;
    const heartScale = Math.max(0.65, d.size / 96);
    this.heartTrail.push({
      x: d.x + (Math.random() - 0.5) * (d.size * 0.24),
      y: d.y + d.size * 0.24,
      vx: -d.vx * 0.12 + (Math.random() - 0.5) * 16,
      vy: -14 - Math.random() * 18,
      size: (7 + Math.random() * 6) * heartScale,
      tilt: (Math.random() - 0.5) * 0.6,
      life: 0,
      maxLife: 1.25 + Math.random() * 0.55,
      color: RED_HEART_COLORS[Math.floor(Math.random() * RED_HEART_COLORS.length)],
    });

    if (this.heartTrail.length > 160) {
      this.heartTrail.shift();
    }
  }

  stepDancers(dt) {
    const w = this.width || window.innerWidth;
    const h = this.height || window.innerHeight;
    const fps = this.config.fps;
    const box = this.getAnchorBox();

    const nextTrail = [];
    for (let i = 0; i < this.heartTrail.length; i++) {
      const ht = this.heartTrail[i];
      ht.life += dt;
      if (ht.life >= ht.maxLife) continue;
      ht.x += ht.vx * dt;
      ht.y += ht.vy * dt;
      nextTrail.push(ht);
    }
    this.heartTrail = nextTrail;

    for (let i = 0; i < this.dancers.length; i++) {
      const d = this.dancers[i];
      const def = this.sprites.get(d.spriteKey) || this.getSpriteDefinition(d.spriteKey);
      d.frameFloat = (d.frameFloat + dt * fps) % def.totalFrames;
      d.hopPhase += dt * 4.2;

      d.trailTimer += dt;
      if (d.trailTimer >= 0.16) {
        d.trailTimer = 0;
        this.emitHeartForDancer(d);
      }

      if (this.reducedMotion || this.config.speed <= 0) continue;

      d.x += d.vx * dt;
      d.y += d.vy * dt;

      const { minX, maxX, minY, maxY, safeRx, safeRy } = this.getRoamingBounds(w, h, d.size, box);

      if (d.x < minX) {
        d.x = minX;
        d.vx = Math.abs(d.vx);
      } else if (d.x > maxX) {
        d.x = maxX;
        d.vx = -Math.abs(d.vx);
      }

      if (d.y < minY) {
        d.y = minY;
        d.vy = Math.abs(d.vy);
      } else if (d.y > maxY) {
        d.y = maxY;
        d.vy = -Math.abs(d.vy);
      }

      const dx = d.x - box.cx;
      const dy = d.y - box.cy;
      const normDist = Math.hypot(dx / safeRx, dy / safeRy);
      if (normDist < 1) {
        let nx;
        let ny;
        if (normDist > 0.001) {
          nx = dx / normDist;
          ny = dy / normDist;
        } else {
          const fallbackAngle = i * Math.PI * 0.5 + Math.atan2(d.vy || 1, d.vx || 1);
          nx = Math.cos(fallbackAngle) * safeRx;
          ny = Math.sin(fallbackAngle) * safeRy;
        }
        d.x = box.cx + nx;
        d.y = box.cy + ny;
        const dot = d.vx * nx + d.vy * ny;
        if (dot < 0) {
          const nLen = Math.hypot(nx, ny) || 1;
          const ux = nx / nLen;
          const uy = ny / nLen;
          const vDot = d.vx * ux + d.vy * uy;
          d.vx -= 2 * vDot * ux;
          d.vy -= 2 * vDot * uy;
        }

        if (d.x < minX) {
          d.x = minX;
          d.vx = Math.abs(d.vx);
        } else if (d.x > maxX) {
          d.x = maxX;
          d.vx = -Math.abs(d.vx);
        }

        if (d.y < minY) {
          d.y = minY;
          d.vy = Math.abs(d.vy);
        } else if (d.y > maxY) {
          d.y = maxY;
          d.vy = -Math.abs(d.vy);
        }
      }
    }
  }

  drawHeartShape(ctx, size) {
    const s = size * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.7);
    ctx.bezierCurveTo(-s * 1.35, -s * 0.2, -s * 0.9, -s * 1.35, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.9, -s * 1.35, s * 1.35, -s * 0.2, 0, s * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  draw() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.heartTrail.length; i++) {
      const ht = this.heartTrail[i];
      const progress = ht.life / ht.maxLife;
      const alpha = Math.max(0, 0.92 * (1 - progress * progress));
      const scale = 0.8 + progress * 0.35;

      ctx.save();
      ctx.translate(ht.x, ht.y);
      ctx.rotate(ht.tilt);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ht.color;
      this.drawHeartShape(ctx, ht.size * scale);
      ctx.restore();
    }

    for (let i = 0; i < this.dancers.length; i++) {
      const d = this.dancers[i];
      const spriteEntry = this.sprites.get(d.spriteKey);
      if (!spriteEntry || !spriteEntry.loaded || !spriteEntry.image) continue;

      const rect = getSpriteFrameRect(d.frameFloat, {
        cols: spriteEntry.cols,
        rows: spriteEntry.rows,
        totalFrames: spriteEntry.totalFrames,
        imageWidth: spriteEntry.image.naturalWidth,
        imageHeight: spriteEntry.image.naturalHeight,
      });

      const drawW = d.size;
      const drawH = d.size * (rect.sh / Math.max(1, rect.sw));
      const bobY = this.reducedMotion ? 0 : Math.sin(d.hopPhase) * 3.5;

      ctx.save();
      ctx.translate(d.x, d.y + bobY);

      const glowRadius = Math.max(drawW, drawH) * 0.58;
      const grad = ctx.createRadialGradient(0, 0, drawW * 0.08, 0, 0, glowRadius);
      grad.addColorStop(0, spriteEntry.glowInner || 'rgba(255, 224, 210, 0.22)');
      grad.addColorStop(0.65, spriteEntry.glowOuter || 'rgba(189, 178, 255, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      if (d.vx < -4) {
        ctx.scale(-1, 1);
      }

      ctx.globalAlpha = 0.94;
      ctx.drawImage(
        spriteEntry.image,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        -drawW / 2,
        -drawH / 2,
        drawW,
        drawH
      );
      ctx.restore();
    }
  }

  async start() {
    if (!this.config.enabled || !this.canvas) {
      if (this.canvas) this.canvas.hidden = true;
      return;
    }

    const token = this.modeToken;
    this.canvas.hidden = false;
    const anyLoaded = await this.loadSprites();
    if (!anyLoaded || token !== this.modeToken) return;

    if (!this.dancers.length) {
      this.spawnDancers();
    }

    if (this.reducedMotion) {
      this.draw();
      return;
    }

    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();

    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.stepDancers(dt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  async switchMode({ spritePreset, anchorElement, roamArea } = {}) {
    this.modeToken += 1;
    const token = this.modeToken;

    if (['both', 'dancing_panda', 'purple_butterfly'].includes(spritePreset)) {
      this.config.spritePreset = spritePreset;
    }
    if (anchorElement !== undefined) {
      this.anchorElement = anchorElement;
    }
    if (roamArea === 'portrait' || roamArea === 'viewport') {
      this.config.roamArea = roamArea;
    }

    if (!this.config.enabled || !this.canvas) return;
    await this.loadSprites();
    if (token !== this.modeToken) return;
    this.resize();
    this.spawnDancers();
    if (!this.running) {
      await this.start();
    } else if (this.reducedMotion) {
      this.draw();
    }
  }

  stop() {
    this.modeToken += 1;
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.heartTrail = [];
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  destroy() {
    this.stop();
    if (typeof window !== 'undefined' && this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }
}
