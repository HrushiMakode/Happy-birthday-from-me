const COVER_PALETTE = ['#d1a9e3', '#b887cf', '#e6c67c', '#fbf1e6', '#ffffff', '#c78de3'];
const CLOSING_PALETTE = ['#f3dff4', '#dfb8e7', '#e6c67c', '#ffffff', '#f5a7bc'];
const DEFAULT_PAGE_PALETTE = ['#e2c3f3', '#fbf1e6', '#e6c67c', '#f5a7bc', '#ffffff'];

function formatStopColor(stop) {
  if (typeof stop === 'string') return stop;
  if (Array.isArray(stop) && stop.length >= 3) {
    return `rgb(${Math.round(stop[0])}, ${Math.round(stop[1])}, ${Math.round(stop[2])})`;
  }
  return '#e9c7ff';
}

export function getGlitterPaletteForPage(page) {
  if (!page) return DEFAULT_PAGE_PALETTE;
  if (page.type === 'cover') return COVER_PALETTE;
  if (page.type === 'closing') return CLOSING_PALETTE;
  const pageColors = Array.isArray(page.gradientStops)
    ? page.gradientStops.map(formatStopColor)
    : [];
  return [...pageColors, '#e6c67c', '#d8b4f8', '#fbf1e6', '#ffffff'];
}

export function computeGlitterParticleCount(viewportWidth, configuredCount = 1800) {
  const hasConfigured =
    configuredCount !== null &&
    configuredCount !== undefined &&
    String(configuredCount).trim() !== '';
  const num = hasConfigured ? Number(configuredCount) : 1800;
  const clamped = Math.min(5000, Math.max(0, Number.isFinite(num) ? Math.round(num) : 1800));
  if (clamped === 0) return 0;
  if ((Number(viewportWidth) || 1280) < 720) {
    return clamped >= 1000 ? Math.max(1000, Math.round(clamped * 0.78)) : clamped;
  }
  return clamped;
}

export class BookGlitterBurst {
  constructor({ canvas, reducedMotion = false } = {}) {
    this.canvas = canvas || null;
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.reducedMotion = Boolean(reducedMotion);
    this.particles = [];
    this.rafId = null;
    this.lastTime = null;
    this.width = 0;
    this.height = 0;
    this.resizeHandler = () => this.resize();

    if (this.canvas && typeof window !== 'undefined') {
      this.resize();
      window.addEventListener('resize', this.resizeHandler);
    }
  }

  resize() {
    if (!this.canvas || !this.ctx || typeof window === 'undefined') return;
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
  }

  burstFromRect(rect, { direction = 'next', page = null, particleCount = 1800 } = {}) {
    if (this.reducedMotion || !rect || rect.width < 20 || rect.height < 20) return 0;

    const vpW = this.width || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const count = computeGlitterParticleCount(vpW, particleCount);
    if (count <= 0) return 0;
    const palette = getGlitterPaletteForPage(page);
    const dirSign = direction === 'prev' ? 1 : -1;

    // Cap total active particles across rapid consecutive flips to preserve 60fps
    const maxQueued = Math.max(3000, count * 2);
    if (this.particles.length > maxQueued) {
      this.particles.splice(0, this.particles.length - count);
    }

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const x = rect.left + u * rect.width;
      const y = rect.top + v * rect.height;

      // Curl wave releases from the turning edge first
      const waveProgress = direction === 'prev' ? u : 1 - u;
      const delay = waveProgress * 0.28 + Math.random() * 0.08;

      const baseSpeed = 95 + waveProgress * 195 + Math.random() * 140;
      const isHeroSparkle = i % 7 === 0;

      this.particles.push({
        x,
        y,
        vx: dirSign * baseSpeed + (Math.random() - 0.5) * 75,
        vy: -55 + (v - 0.5) * 90 + (Math.random() - 0.5) * 70,
        gravity: 95 + Math.random() * 65,
        drag: 0.986,
        size: isHeroSparkle ? 4.2 + Math.random() * 3.4 : 2.1 + Math.random() * 2.8,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 7,
        curlAmp: 16 + Math.random() * 28,
        curlFreq: 3.5 + Math.random() * 3.5,
        curlPhase: Math.random() * Math.PI * 2,
        twinkleFreq: 8 + Math.random() * 12,
        twinklePhase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
        isHeroSparkle,
        elapsed: 0,
        delay,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.78,
      });
    }

    if (this.ctx) {
      this.ensureLoop();
    }
    return count;
  }

  ensureLoop() {
    if (this.rafId !== null || !this.ctx) return;
    this.lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.ctx.clearRect(0, 0, this.width, this.height);

      const alive = [];
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.elapsed += dt;
        if (p.elapsed < p.delay) {
          alive.push(p);
          continue;
        }

        p.life += dt;
        if (p.life >= p.maxLife) continue;

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity * dt;
        const swirlY = Math.sin(p.life * p.curlFreq + p.curlPhase) * p.curlAmp;
        p.x += p.vx * dt;
        p.y += (p.vy + swirlY) * dt;
        p.rot += p.vRot * dt;

        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(1, p.life / 0.08);
        const fadeOut = progress > 0.58 ? 1 - (progress - 0.58) / 0.42 : 1;
        const twinkle = 0.52 + 0.48 * Math.sin(p.life * p.twinkleFreq + p.twinklePhase);
        const alpha = Math.max(0, fadeIn * fadeOut * twinkle);

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = p.color;

        const s = p.size;
        if (p.isHeroSparkle) {
          this.ctx.fillRect(-s * 1.1, -0.75, s * 2.2, 1.5);
          this.ctx.fillRect(-0.75, -s * 1.1, 1.5, s * 2.2);
        } else {
          this.ctx.fillRect(-s * 0.5, -s * 0.5, s, s * 0.82);
        }
        this.ctx.restore();

        alive.push(p);
      }

      this.particles = alive;
      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  clear() {
    this.particles = [];
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  destroy() {
    this.clear();
    if (typeof window !== 'undefined' && this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }
}
