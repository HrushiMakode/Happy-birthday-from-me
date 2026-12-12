const DEFAULT_HEART_COLORS = ['#ffa6c1', '#ff8fab', '#ffd6a5', '#f4acb7', '#ffe5ec'];

function rgbToCss(rgb, alpha = 0.85) {
  if (!Array.isArray(rgb) || rgb.length < 3) return `rgba(255, 166, 193, ${alpha})`;
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;
}

export class HeartsOverlayController {
  constructor({ canvas, container, enabled = true, reducedMotion = false, count = 16 }) {
    this.canvas = canvas;
    this.container = container || (canvas ? canvas.parentElement : null);
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.enabled = Boolean(enabled);
    this.reducedMotion = Boolean(reducedMotion);
    this.count = Math.max(4, Math.min(36, Number(count) || 16));

    this.width = 0;
    this.height = 0;
    this.hearts = [];
    this.colors = [...DEFAULT_HEART_COLORS];
    this.rafId = null;
    this.running = false;
    this.lastTime = null;
    this.resizeHandler = () => this.resize();
    this.resizeObserver = null;

    if (this.canvas) {
      this.resize();
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', this.resizeHandler);
      }
      if (typeof ResizeObserver !== 'undefined' && this.container) {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(this.container);
      }
    }
  }

  resize() {
    if (!this.canvas || !this.ctx || !this.container) return;
    const rect = this.container.getBoundingClientRect();
    const w = rect.width > 0 ? Math.max(1, Math.round(rect.width)) : 420;
    const h = rect.height > 0 ? Math.max(1, Math.round(rect.height)) : 420;
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);

    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  applyPalette(gradientStops) {
    if (!Array.isArray(gradientStops) || !gradientStops.length) {
      this.colors = [...DEFAULT_HEART_COLORS];
      return;
    }
    const tinted = gradientStops.map((stop) =>
      Array.isArray(stop) ? rgbToCss(stop, 0.9) : String(stop)
    );
    this.colors = [...tinted, '#ffa6c1', '#fff0f3'];
  }

  makeHeart(randomY = false) {
    const w = this.width || 420;
    const h = this.height || 420;
    return {
      x: 16 + Math.random() * Math.max(40, w - 32),
      y: randomY ? Math.random() * h : -12 - Math.random() * 48,
      size: 6 + Math.random() * 7.5,
      vy: 24 + Math.random() * 28,
      swayAmp: 8 + Math.random() * 14,
      swayFreq: 1.2 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      tilt: (Math.random() - 0.5) * 0.45,
      colorIdx: Math.floor(Math.random() * 100),
      alphaScale: 0.55 + Math.random() * 0.35,
    };
  }

  spawnHearts() {
    this.hearts = [];
    for (let i = 0; i < this.count; i++) {
      this.hearts.push(this.makeHeart(true));
    }
  }

  step(dt) {
    const h = this.height || 420;
    const w = this.width || 420;
    for (let i = 0; i < this.hearts.length; i++) {
      const heart = this.hearts[i];
      heart.y += heart.vy * dt;
      heart.phase += heart.swayFreq * dt;

      if (heart.y > h + 20) {
        const fresh = this.makeHeart(false);
        fresh.x = 16 + Math.random() * Math.max(40, w - 32);
        this.hearts[i] = fresh;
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
    const h = this.height || 420;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.hearts.length; i++) {
      const heart = this.hearts[i];
      const drawX = heart.x + Math.sin(heart.phase) * heart.swayAmp;

      // Smooth fade-in near top and fade-out near bottom
      const fadeIn = Math.min(1, Math.max(0, heart.y / (h * 0.14)));
      const fadeOut = Math.min(1, Math.max(0, (h - heart.y) / (h * 0.22)));
      const alpha = heart.alphaScale * Math.min(fadeIn, fadeOut);
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.translate(drawX, heart.y);
      ctx.rotate(heart.tilt + Math.sin(heart.phase * 0.7) * 0.14);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.colors[heart.colorIdx % this.colors.length];
      this.drawHeartShape(ctx, heart.size);
      ctx.restore();
    }
  }

  start() {
    if (!this.enabled || this.reducedMotion || !this.canvas) {
      if (this.canvas) this.canvas.hidden = true;
      return;
    }

    this.canvas.hidden = false;
    this.resize();
    if (!this.hearts.length) {
      this.spawnHearts();
    }

    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();

    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.step(dt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  destroy() {
    this.stop();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (typeof window !== 'undefined' && this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }
}
