const DEFAULT_CONFETTI_COLORS = ['#ffd6a5', '#ffa6c1', '#bdb2ff', '#fff5eb', '#a0c4ff'];
const MAX_PARTICLES = 800;

function rgbTupleToCss(rgb, alpha = 1) {
  if (!Array.isArray(rgb) || rgb.length < 3) return `rgba(255, 214, 165, ${alpha})`;
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;
}

function paletteToColors(gradientStops) {
  if (!Array.isArray(gradientStops) || !gradientStops.length) {
    return DEFAULT_CONFETTI_COLORS;
  }
  const derived = gradientStops.map((stop) =>
    Array.isArray(stop) ? rgbTupleToCss(stop, 1) : String(stop)
  );
  return [...derived, '#fff5eb', '#ffd6e0'];
}

export class CelebrationController {
  constructor({
    balloonBar,
    confettiCanvas,
    popperLeft = null,
    popperRight = null,
    reducedMotion = false,
    balloonsEnabled = true,
    confettiEnabled = true,
    poppersEnabled = true,
    beatSyncEnabled = true,
  }) {
    this.balloonBar = balloonBar;
    this.canvas = confettiCanvas;
    this.popperLeft = popperLeft;
    this.popperRight = popperRight;
    this.ctx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
    this.reducedMotion = Boolean(reducedMotion);
    this.balloonsEnabled = Boolean(balloonsEnabled);
    this.confettiEnabled = Boolean(confettiEnabled);
    this.poppersEnabled = Boolean(poppersEnabled);
    this.beatSyncEnabled = Boolean(beatSyncEnabled);
    this.beatPopperSide = 'left';

    this.particles = [];
    this.rafId = null;
    this.lastTime = null;
    this.balloons = [];
    this.currentColors = DEFAULT_CONFETTI_COLORS;
    this.respawnTimers = new Set();
    this.popperTimers = new Map();
    this.resizeHandler = () => this.resizeCanvas();

    if (this.canvas && typeof window !== 'undefined') {
      this.resizeCanvas();
      window.addEventListener('resize', this.resizeHandler);
    }

    if (this.balloonBar && this.balloonsEnabled) {
      this.buildBalloons();
    } else if (this.balloonBar) {
      this.balloonBar.hidden = true;
    }

    this.bindPoppers();
  }

  bindPoppers() {
    if (!this.poppersEnabled) {
      if (this.popperLeft) this.popperLeft.hidden = true;
      if (this.popperRight) this.popperRight.hidden = true;
      return;
    }

    if (this.popperLeft) {
      this.popperLeft.hidden = false;
      this.popperLeft.addEventListener('click', (e) => {
        e.stopPropagation();
        this.popPartyPopper(this.popperLeft, 'left');
      });
    }
    if (this.popperRight) {
      this.popperRight.hidden = false;
      this.popperRight.addEventListener('click', (e) => {
        e.stopPropagation();
        this.popPartyPopper(this.popperRight, 'right');
      });
    }
  }

  popPartyPopper(btn, side = 'left') {
    if (!this.poppersEnabled || !btn || this.reducedMotion) return;

    const prevTimer = this.popperTimers.get(btn);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
    }
    btn.classList.remove('is-popping');
    if (typeof btn.offsetWidth === 'number') {
      void btn.offsetWidth;
    }
    btn.classList.add('is-popping');
    const timer = window.setTimeout(() => {
      this.popperTimers.delete(btn);
      btn.classList.remove('is-popping');
    }, 450);
    this.popperTimers.set(btn, timer);

    if (!this.confettiEnabled || !this.ctx) return;

    const rect = btn.getBoundingClientRect();
    const ox = side === 'left' ? rect.left + rect.width * 0.72 : rect.left + rect.width * 0.28;
    const oy = rect.top + rect.height * 0.28;
    const baseAngle = side === 'left' ? -Math.PI * 0.28 : -Math.PI * 0.72;
    const spread = Math.PI * 0.34;
    const count = 46;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const speed = 340 + Math.random() * 440;
      this.particles.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 390,
        drag: 0.975,
        w: 5 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        color: this.currentColors[i % this.currentColors.length],
        life: 0,
        maxLife: 2.0 + Math.random() * 1.1,
      });
    }

    this.capParticles();
    this.ensureLoop();
  }

  popPartyPoppers() {
    if (!this.poppersEnabled) return;
    if (this.popperLeft) this.popPartyPopper(this.popperLeft, 'left');
    if (this.popperRight) this.popPartyPopper(this.popperRight, 'right');
  }

  resizeCanvas() {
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
  }

  buildBalloons() {
    if (!this.balloonBar) return;
    this.balloonBar.hidden = false;
    this.balloonBar.innerHTML = '';
    this.balloons = [];

    const count = window.innerWidth < 640 ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'balloon';
      btn.setAttribute('aria-label', 'Pop balloon');
      if (this.reducedMotion) {
        btn.style.animation = 'none';
      } else {
        btn.style.setProperty('--bob-delay', `${(i * 0.45).toFixed(2)}s`);
        btn.style.setProperty('--bob-duration', `${(3.6 + (i % 3) * 0.65).toFixed(2)}s`);
        btn.style.setProperty('--balloon-tilt', `${((i % 2 === 0 ? -1 : 1) * (2 + (i % 3))).toFixed(1)}deg`);
      }

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 44 68');
      svg.setAttribute('class', 'balloon-svg');
      svg.innerHTML = `
        <defs>
          <radialGradient id="bgrad-${i}" cx="35%" cy="28%" r="70%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
            <stop offset="32%" stop-color="var(--balloon-color, #ffa6c1)" stop-opacity="0.88" />
            <stop offset="100%" stop-color="var(--balloon-color-deep, #bdb2ff)" stop-opacity="0.72" />
          </radialGradient>
        </defs>
        <path d="M22 44 Q20 55 24 66" stroke="rgba(255,255,255,0.22)" stroke-width="1" fill="none" />
        <ellipse cx="22" cy="22" rx="16" ry="20" fill="url(#bgrad-${i})" stroke="rgba(255,255,255,0.24)" stroke-width="0.8" />
        <polygon points="22,42 19,45 25,45" fill="var(--balloon-color, #ffa6c1)" opacity="0.85" />
      `;

      btn.appendChild(svg);
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.popBalloon(btn, true);
      });

      this.balloonBar.appendChild(btn);
      this.balloons.push(btn);
    }

    this.applyBalloonPalette(null);
  }

  applyBalloonPalette(gradientStops) {
    this.currentColors = paletteToColors(gradientStops);
    if (!this.balloons.length) return;

    this.balloons.forEach((btn, idx) => {
      const c1 = this.currentColors[idx % this.currentColors.length];
      const c2 = this.currentColors[(idx + 1) % this.currentColors.length];
      btn.style.setProperty('--balloon-color', c1);
      btn.style.setProperty('--balloon-color-deep', c2);
    });
  }

  popBalloon(btn, respawn = true) {
    if (!btn || btn.classList.contains('is-popped')) return;

    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.42;

    btn.classList.add('is-popped');
    this.spawnBurst(cx, cy, 24);

    if (respawn) {
      const timer = window.setTimeout(() => {
        this.respawnTimers.delete(timer);
        btn.classList.remove('is-popped');
      }, 2100);
      this.respawnTimers.add(timer);
    }
  }

  capParticles() {
    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
  }

  spawnBurst(x, y, count = 24) {
    if (this.reducedMotion || !this.confettiEnabled || !this.ctx) return;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 110 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 340,
        drag: 0.96,
        w: 4 + Math.random() * 5,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        color: this.currentColors[i % this.currentColors.length],
        life: 0,
        maxLife: 1.1 + Math.random() * 0.7,
      });
    }

    this.capParticles();
    this.ensureLoop();
  }

  spawnTopShower(count = 85) {
    if (this.reducedMotion || !this.confettiEnabled || !this.ctx) return;

    const w = this.width || window.innerWidth;
    // Focus shower more densely over the right/center portrait area on desktop while spanning top
    const minX = w > 860 ? w * 0.25 : 0;
    const spanX = w > 860 ? w * 0.72 : w;

    for (let i = 0; i < count; i++) {
      const x = minX + Math.random() * spanX;
      const y = -12 - Math.random() * 60;
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 110,
        vy: 120 + Math.random() * 210,
        gravity: 210,
        drag: 0.992,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        color: this.currentColors[i % this.currentColors.length],
        life: 0,
        maxLife: 2.2 + Math.random() * 1.1,
      });
    }

    this.capParticles();
    this.ensureLoop();
  }

  spawnGlitterShow(count = 110) {
    if (this.reducedMotion || !this.confettiEnabled || !this.ctx) return;

    const w = this.width || window.innerWidth;
    const h = this.height || window.innerHeight;
    const glitterColors = ['#fff5d6', '#ffffff', '#ffd6e0', ...this.currentColors];

    for (let i = 0; i < count; i++) {
      const fromPortraitArea = i < count * 0.72 && w > 860;
      const x = fromPortraitArea
        ? w * 0.34 + Math.random() * (w * 0.62)
        : Math.random() * w;
      const y = -10 + Math.random() * (h * 0.48);

      this.particles.push({
        kind: 'glitter',
        x,
        y,
        vx: (Math.random() - 0.5) * 48,
        vy: 34 + Math.random() * 68,
        gravity: 38,
        drag: 0.985,
        w: 3 + Math.random() * 4.5,
        h: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3.5,
        twinkleFreq: 7 + Math.random() * 9,
        twinklePhase: Math.random() * Math.PI * 2,
        color: glitterColors[i % glitterColors.length],
        life: 0,
        maxLife: 2.2 + Math.random() * 1.2,
      });
    }

    this.capParticles();
    this.ensureLoop();
  }

  drawStarGlitter(ctx, size) {
    const outer = size;
    const inner = size * 0.28;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  celebrateChapterChange(gradientStops) {
    this.applyBalloonPalette(gradientStops);
    if (this.reducedMotion) return;

    if (this.balloonsEnabled && this.balloons.length) {
      this.balloons.forEach((btn, idx) => {
        const timer = window.setTimeout(() => {
          this.respawnTimers.delete(timer);
          this.popBalloon(btn, true);
        }, idx * 55);
        this.respawnTimers.add(timer);
      });
    }

    if (this.confettiEnabled) {
      this.popPartyPoppers();
      this.spawnTopShower(88);
      this.spawnGlitterShow(110);
    }
  }

  triggerBeatReaction(kind = 'beat') {
    if (this.reducedMotion || !this.beatSyncEnabled) return;

    if (kind === 'drop') {
      if (this.balloonsEnabled && this.balloons.length) {
        const unpopped = this.balloons.filter((btn) => !btn.classList.contains('is-popped'));
        unpopped.forEach((btn, idx) => {
          if (idx === 0) {
            this.popBalloon(btn, true);
            return;
          }
          let timer = null;
          let fired = false;
          timer = window.setTimeout(() => {
            fired = true;
            if (timer !== null) this.respawnTimers.delete(timer);
            this.popBalloon(btn, true);
          }, idx * 45);
          if (!fired) this.respawnTimers.add(timer);
        });
      }
      this.popPartyPoppers();
      return;
    }

    if (this.balloonsEnabled && this.balloons.length) {
      const unpopped = this.balloons.filter((btn) => !btn.classList.contains('is-popped'));
      if (unpopped.length) {
        const target = unpopped[Math.floor(Math.random() * unpopped.length)];
        this.popBalloon(target, true);
      }
    }

    if (this.poppersEnabled) {
      const side = this.beatPopperSide;
      const btn = side === 'left' ? this.popperLeft : this.popperRight;
      if (btn) {
        this.popPartyPopper(btn, side);
      }
      this.beatPopperSide = side === 'left' ? 'right' : 'left';
    }
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const timer of this.respawnTimers) {
      window.clearTimeout(timer);
    }
    this.respawnTimers.clear();
    for (const [btn, timer] of this.popperTimers) {
      window.clearTimeout(timer);
      if (btn && btn.classList) btn.classList.remove('is-popping');
    }
    this.popperTimers.clear();
    this.particles = [];
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width || 0, this.height || 0);
    }
    if (typeof window !== 'undefined' && this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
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
        p.life += dt;
        if (p.life >= p.maxLife || p.y > this.height + 40) continue;

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const fadeStart = p.maxLife * 0.68;
        let alpha =
          p.life < fadeStart ? 0.92 : Math.max(0, 0.92 * (1 - (p.life - fadeStart) / (p.maxLife - fadeStart)));

        if (p.kind === 'glitter') {
          const twinkle = 0.28 + 0.72 * Math.abs(Math.sin(p.life * p.twinkleFreq + p.twinklePhase));
          alpha *= twinkle;
        }

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = p.color;
        if (p.kind === 'glitter') {
          this.drawStarGlitter(this.ctx, p.w);
        } else {
          this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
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
}
