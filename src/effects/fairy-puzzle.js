import { getSpriteFrameRect } from './dancing-pandas.js';

const DEFAULT_FAIRY_SRC = '/user-data/sprite_sheet/fairy/fairy.png';
const SPARKLE_COLORS = ['#ffe599', '#ffffff', '#e0b3ff', '#ffb8d0', '#b8f2e6'];

let cachedKeyedFairyPromise = null;
let cachedKeyedFairySrc = '';

function seededRandom(seed) {
  let state = (Math.floor(Number(seed)) || 1) % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const ROW_LAYOUTS = {
  1: [1],
  2: [2],
  3: [1, 2],
  4: [2, 2],
  5: [2, 3],
  6: [3, 3],
  7: [2, 3, 2],
  8: [3, 2, 3],
  9: [3, 3, 3],
  10: [3, 4, 3],
  11: [4, 3, 4],
  12: [4, 4, 4],
};

/**
 * Generates N (1..12) interlocking organic amoeba-shaped puzzle regions covering [0..width, 0..height].
 * Adjacent rows and columns share identical wavy curves so the assembled photo is seamless.
 */
export function generateAmoebaRegions(pieceCount, width, height, seed = 1) {
  const w = Math.max(40, Number(width) || 300);
  const h = Math.max(40, Number(height) || 300);
  const rawCount = Math.round(Number(pieceCount) || 4);
  const count = Math.min(12, Math.max(1, Number.isFinite(rawCount) ? rawCount : 4));
  const rand = seededRandom(seed + count * 97);

  if (count === 1) {
    return [
      {
        index: 0,
        points: [
          { x: 0, y: 0 },
          { x: w, y: 0 },
          { x: w, y: h },
          { x: 0, y: h },
        ],
        cx: w * 0.5,
        cy: h * 0.5,
      },
    ];
  }

  let rowCounts = ROW_LAYOUTS[count] || [2, 2];
  if (count === 2 && h > w) rowCounts = [1, 1];
  if (count === 6 && h > w * 1.15) rowCounts = [2, 2, 2];

  const rows = rowCounts.length;
  const rowH = h / rows;

  // Continuous horizontal amoeba seams y(x) for each row boundary r = 0..rows
  const rowSeamParams = [];
  for (let r = 0; r <= rows; r++) {
    rowSeamParams.push({
      baseY: r * rowH,
      isBorder: r === 0 || r === rows,
      freq1: 1.4 + rand() * 1.1,
      freq2: 2.8 + rand() * 1.2,
      phase1: rand() * Math.PI * 2,
      phase2: rand() * Math.PI * 2,
      amp1: (rand() > 0.5 ? 1 : -1) * rowH * (0.1 + rand() * 0.08),
      amp2: (rand() > 0.5 ? 1 : -1) * rowH * (0.04 + rand() * 0.04),
    });
  }

  const evalRowY = (r, x) => {
    const p = rowSeamParams[r];
    if (p.isBorder) return p.baseY;
    const t = Math.max(0, Math.min(1, x / w));
    const wave =
      Math.sin(t * Math.PI * p.freq1 + p.phase1) * p.amp1 +
      Math.sin(t * Math.PI * p.freq2 + p.phase2) * p.amp2;
    return Math.max(6, Math.min(h - 6, p.baseY + wave));
  };

  const sampleHorizontalCurve = (r, xStart, xEnd) => {
    const steps = 12;
    const pts = [];
    for (let s = 0; s <= steps; s++) {
      const x = xStart + ((xEnd - xStart) * s) / steps;
      pts.push({ x, y: evalRowY(r, x) });
    }
    return pts;
  };

  const regions = [];
  for (let r = 0; r < rows; r++) {
    const cols = rowCounts[r];
    const cellW = w / cols;
    const dividers = [];

    for (let c = 0; c <= cols; c++) {
      if (c === 0 || c === cols) {
        const bx = c === 0 ? 0 : w;
        dividers.push([
          { x: bx, y: evalRowY(r, bx) },
          { x: bx, y: evalRowY(r + 1, bx) },
        ]);
        continue;
      }

      const xTop = Math.max(8, Math.min(w - 8, c * cellW + (rand() - 0.5) * cellW * 0.24));
      const xBot = Math.max(8, Math.min(w - 8, c * cellW + (rand() - 0.5) * cellW * 0.24));
      const yTop = evalRowY(r, xTop);
      const yBot = evalRowY(r + 1, xBot);
      const amp = (rand() > 0.5 ? 1 : -1) * cellW * (0.12 + rand() * 0.09);
      const freq = 1.6 + rand() * 0.9;
      const steps = 12;
      const pts = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        const offsetX = env * Math.sin(t * Math.PI * freq) * amp;
        pts.push({
          x: Math.max(2, Math.min(w - 2, xTop + (xBot - xTop) * t + offsetX)),
          y: yTop + (yBot - yTop) * t,
        });
      }
      dividers.push(pts);
    }

    for (let c = 0; c < cols; c++) {
      const leftDiv = dividers[c];
      const rightDiv = dividers[c + 1];
      const topPts = sampleHorizontalCurve(r, leftDiv[0].x, rightDiv[0].x);
      const bottomPts = sampleHorizontalCurve(
        r + 1,
        rightDiv[rightDiv.length - 1].x,
        leftDiv[leftDiv.length - 1].x
      );
      const leftRev = [...leftDiv].reverse();

      const combined = [
        ...topPts,
        ...rightDiv.slice(1),
        ...bottomPts.slice(1),
        ...leftRev.slice(1, -1),
      ];

      let sumX = 0;
      let sumY = 0;
      for (const pt of combined) {
        sumX += pt.x;
        sumY += pt.y;
      }
      const cx = combined.length ? sumX / combined.length : (c + 0.5) * cellW;
      const cy = combined.length ? sumY / combined.length : (r + 0.5) * rowH;

      regions.push({
        index: regions.length,
        points: combined,
        cx,
        cy,
      });
    }
  }

  return regions;
}

/**
 * Flood-fills connected exterior white background from borders to transparent while
 * preserving internal whites (wings, eyes, star sparkle) cleanly.
 */
export function keyOutWhiteBackground(img, cols = 6, rows = 4) {
  if (typeof document === 'undefined') return img;
  const rawW = img.naturalWidth || img.width;
  const rawH = img.naturalHeight || img.height;
  if (!rawW || !rawH) return img;

  // Cap sprite sheet dimensions cleanly to ~1200x800 (divisible by cols/rows) for fast 60fps drawing
  const safeCols = Math.max(1, Math.round(Number(cols) || 6));
  const safeRows = Math.max(1, Math.round(Number(rows) || 4));
  const targetCellW = Math.max(1, Math.min(208, Math.round(rawW / safeCols)));
  const targetCellH = Math.max(1, Math.min(208, Math.round(rawH / safeRows)));
  const w = targetCellW * safeCols;
  const h = targetCellH * safeRows;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const isEdgeWhite = (idx4) => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const a = data[idx4 + 3];
    if (a < 180) return true;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max > 224 && max - min < 34;
  };

  // Sample corners: skip keying if sprite already has a transparent background
  const cornerIdx = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
  const whiteCornerCount = cornerIdx.reduce(
    (count, i) => count + (data[i + 3] > 235 && isEdgeWhite(i) ? 1 : 0),
    0
  );
  if (whiteCornerCount < 3) {
    return off;
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (p) => {
    if (visited[p]) return;
    const i4 = p * 4;
    if (!isEdgeWhite(i4)) return;
    visited[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueue(p - 1);
    if (x < w - 1) enqueue(p + 1);
    if (y > 0) enqueue(p - w);
    if (y < h - 1) enqueue(p + w);
  }

  // Soft 1px feather around keyed border to avoid crisp halo artifacts
  for (let p = 0; p < w * h; p++) {
    if (visited[p]) continue;
    const i4 = p * 4;
    const a = data[i4 + 3];
    if (a === 0) continue;
    const x = p % w;
    const y = (p - x) / w;
    const touchesCleared =
      (x > 0 && visited[p - 1]) ||
      (x < w - 1 && visited[p + 1]) ||
      (y > 0 && visited[p - w]) ||
      (y < h - 1 && visited[p + w]);
    if (touchesCleared) {
      const lum = (data[i4] + data[i4 + 1] + data[i4 + 2]) / 3;
      const spread =
        Math.max(data[i4], data[i4 + 1], data[i4 + 2]) -
        Math.min(data[i4], data[i4 + 1], data[i4 + 2]);
      if (lum > 185 && spread < 48) {
        data[i4 + 3] = Math.round(a * 0.32);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return off;
}

export function loadKeyedFairySprite(spriteDef = {}) {
  const src = spriteDef.src || DEFAULT_FAIRY_SRC;
  const cols = Number(spriteDef.cols) || 6;
  const rows = Number(spriteDef.rows) || 4;
  const totalFrames = Number(spriteDef.totalFrames) || 24;

  if (cachedKeyedFairyPromise && cachedKeyedFairySrc === src) {
    return cachedKeyedFairyPromise;
  }

  cachedKeyedFairySrc = src;
  cachedKeyedFairyPromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const keyed = keyOutWhiteBackground(img, cols, rows);
      resolve({
        canvas: keyed,
        width: keyed.width || img.naturalWidth,
        height: keyed.height || img.naturalHeight,
        cols,
        rows,
        totalFrames,
      });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

  return cachedKeyedFairyPromise;
}

function easeOutCubic(t) {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv;
}

function easeInCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c;
}

function traceAmoebaPath(ctx, points) {
  if (!points || points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
}

function drawCoverImage(ctx, img, w, h) {
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/**
 * Coordinates the multi-fairy flight + slow wand spell + organic amoeba puzzle assembly
 * on an active Memory Book Polaroid photo.
 */
export class FairyPuzzleOrchestrator {
  constructor({ overlayCanvas, spriteDef = {}, reducedMotion = false } = {}) {
    this.overlayCanvas = overlayCanvas || null;
    this.overlayCtx = this.overlayCanvas ? this.overlayCanvas.getContext('2d') : null;
    this.spriteDef = spriteDef;
    this.reducedMotion = Boolean(reducedMotion);

    this.rafId = null;
    this.activeRun = null;
    this.sparkles = [];
    this.lastFrameTime = null;
    this.revealToken = 0;
    this.resizeHandler = () => this.resizeOverlay();
    this.resizeOverlay();

    if (typeof window !== 'undefined' && this.overlayCanvas) {
      window.addEventListener('resize', this.resizeHandler);
    }
  }

  resizeOverlay() {
    if (!this.overlayCanvas || !this.overlayCtx || typeof window === 'undefined') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.overlayWidth = w;
    this.overlayHeight = h;
    this.overlayCanvas.width = Math.round(w * dpr);
    this.overlayCanvas.height = Math.round(h * dpr);
    this.overlayCanvas.style.width = `${w}px`;
    this.overlayCanvas.style.height = `${h}px`;
    this.overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  stop() {
    this.revealToken += 1;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.activeRun = null;
    this.sparkles = [];
    if (this.overlayCtx) {
      this.overlayCtx.clearRect(0, 0, this.overlayWidth || 0, this.overlayHeight || 0);
    }
  }

  destroy() {
    this.stop();
    if (typeof window !== 'undefined' && this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }

  computeTiming(pieceCount, speedMultiplier = 1) {
    const speed = Math.min(3, Math.max(0.4, Number(speedMultiplier) || 1));
    const flyInSec = 0.44 / speed;
    const castSec = 0.9 / speed;
    const flyOutSec = 0.4 / speed;
    // Overlapping relay: next fairy begins flying in while current fairy is casting magic,
    // keeping at least 1 active fairy on screen until the final piece completes.
    const slotSec = Math.max(0.24 / speed, castSec * 0.62);
    const assembleDoneSec = Math.max(0, pieceCount - 1) * slotSec + flyInSec + castSec;
    const totalAnimSec = assembleDoneSec + flyOutSec + 0.18;
    return {
      speed,
      flyInSec,
      castSec,
      flyOutSec,
      slotSec,
      assembleDoneSec,
      totalAnimSec,
    };
  }

  async revealPhoto({
    puzzleCanvas,
    imageSrc,
    pieceCount = 4,
    fairyCount = 4,
    fairySpeed = 1,
    fairySize = 92,
    seed = 1,
    onAssembleComplete,
  }) {
    this.stop();
    if (!puzzleCanvas || !imageSrc || puzzleCanvas.isConnected === false) return;
    const token = this.revealToken;

    const img = await new Promise((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = imageSrc;
    });
    if (!img || token !== this.revealToken || puzzleCanvas.isConnected === false) return;

    const wrapRect = puzzleCanvas.parentElement
      ? puzzleCanvas.parentElement.getBoundingClientRect()
      : { width: 280, height: 280 };
    const cw = Math.max(180, Math.round(wrapRect.width || 280));
    const ch = Math.max(180, Math.round(wrapRect.height || 280));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    puzzleCanvas.width = Math.round(cw * dpr);
    puzzleCanvas.height = Math.round(ch * dpr);
    const pCtx = puzzleCanvas.getContext('2d');
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.reducedMotion) {
      drawCoverImage(pCtx, img, cw, ch);
      if (onAssembleComplete) onAssembleComplete();
      return;
    }

    const regions = generateAmoebaRegions(pieceCount, cw, ch, seed);
    const sprite = await loadKeyedFairySprite(this.spriteDef);
    if (token !== this.revealToken || puzzleCanvas.isConnected === false) return;

    // Shuffle summon order naturally so pieces pop in organically rather than left-to-right
    const order = regions.map((_, i) => i);
    const rng = seededRandom(seed + 42);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    const timing = this.computeTiming(regions.length, fairySpeed);
    const activeFairies = Math.min(12, Math.max(1, Math.round(Number(fairyCount) || 4)));
    const vpW = this.overlayWidth || window.innerWidth || 1280;
    const vpH = this.overlayHeight || window.innerHeight || 720;
    const scaleFactor = Math.min(1.15, Math.max(0.55, vpW / 1200));
    const baseSize = Math.round(Math.min(160, Math.max(48, Number(fairySize) || 92)) * scaleFactor);

    const actors = order.map((regionIdx, stepIdx) => {
      const region = regions[regionIdx];
      // Assign distinct fairy turn index so configured fairyCount takes turns one by one
      const fairyIdx = stepIdx % activeFairies;
      const leftSide = fairyIdx % 2 === 0;
      const laneFrac = ((fairyIdx % 4) + 0.5) / 4;
      const entryX = leftSide ? -baseSize : vpW + baseSize;
      const entryY = vpH * (0.14 + laneFrac * 0.62);
      const exitX = leftSide ? -baseSize * 1.2 : vpW + baseSize * 1.2;
      const exitY = vpH * (0.12 + ((fairyIdx + 2) % 4) * 0.2);

      return {
        fairyIdx,
        region,
        startDelay: stepIdx * timing.slotSec,
        entryX,
        entryY,
        exitX,
        exitY,
        hoverOffsetX: leftSide ? -baseSize * 0.42 : baseSize * 0.42,
        hoverOffsetY: -baseSize * 0.18,
        facingRight: leftSide,
        frameFloat: (fairyIdx * 5) % 24,
        sparkTimer: 0,
        lockSparkFired: false,
      };
    });

    this.activeRun = {
      puzzleCanvas,
      pCtx,
      cw,
      ch,
      img,
      sprite,
      actors,
      timing,
      baseSize,
      elapsed: 0,
      completedNotified: false,
      onAssembleComplete,
    };

    this.lastFrameTime = performance.now();
    this.ensureLoop();
  }

  emitSparkles(x, y, count = 2, burst = false) {
    for (let i = 0; i < count; i++) {
      const angle = burst ? (Math.PI * 2 * i) / count + Math.random() * 0.4 : Math.random() * Math.PI * 2;
      const speed = burst ? 65 + Math.random() * 115 : 18 + Math.random() * 44;
      this.sparkles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst ? 18 : 10),
        size: (burst ? 3.2 : 2.2) + Math.random() * 2.8,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
      });
    }
    if (this.sparkles.length > 420) {
      this.sparkles.splice(0, this.sparkles.length - 420);
    }
  }

  ensureLoop() {
    if (this.rafId !== null) return;
    const tick = (now) => {
      if (!this.activeRun) {
        this.rafId = null;
        return;
      }
      if (this.activeRun.puzzleCanvas.isConnected === false) {
        this.stop();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this.step(dt);
      this.draw(dt);

      if (
        this.activeRun &&
        this.activeRun.elapsed >= this.activeRun.timing.totalAnimSec &&
        this.sparkles.length === 0
      ) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  step(dt) {
    const run = this.activeRun;
    if (!run) return;
    run.elapsed += dt;

    if (!run.completedNotified && run.elapsed >= run.timing.assembleDoneSec) {
      run.completedNotified = true;
      if (typeof run.onAssembleComplete === 'function') {
        run.onAssembleComplete();
      }
    }

    const alive = [];
    for (const sp of this.sparkles) {
      sp.life += dt;
      if (sp.life >= sp.maxLife) continue;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 35 * dt;
      alive.push(sp);
    }
    this.sparkles = alive;
  }

  draw(dt = 0.016) {
    const run = this.activeRun;
    if (!run || run.puzzleCanvas.isConnected === false) return;
    const dtScale = Math.min(2, Math.max(0.05, dt * 60));
    const { puzzleCanvas, pCtx, cw, ch, img, sprite, actors, timing, baseSize, elapsed } = run;
    const rect = puzzleCanvas.getBoundingClientRect();

    // 1. Draw Polaroid amoeba puzzle pieces
    pCtx.clearRect(0, 0, cw, ch);

    if (elapsed >= timing.assembleDoneSec) {
      drawCoverImage(pCtx, img, cw, ch);
    } else {
      // Soft magic parchment backing before pieces lock in
      pCtx.fillStyle = 'rgba(235, 221, 245, 0.35)';
      pCtx.fillRect(0, 0, cw, ch);

      for (const actor of actors) {
        const localT = elapsed - actor.startDelay;
        const { region } = actor;

        if (localT < timing.flyInSec) {
          // Faint waiting amoeba guide outline
          pCtx.save();
          traceAmoebaPath(pCtx, region.points);
          pCtx.strokeStyle = 'rgba(181, 134, 219, 0.28)';
          pCtx.lineWidth = 1.1;
          pCtx.stroke();
          pCtx.restore();
          continue;
        }

        const castProgress = Math.min(1, (localT - timing.flyInSec) / (timing.castSec * 0.85));
        const eased = easeOutCubic(castProgress);
        const scale = 0.68 + eased * 0.32;
        const rot = (1 - eased) * (actor.facingRight ? -0.09 : 0.09);

        pCtx.save();
        pCtx.globalAlpha = Math.min(1, eased * 1.15);
        pCtx.translate(region.cx, region.cy);
        pCtx.rotate(rot);
        pCtx.scale(scale, scale);
        pCtx.translate(-region.cx, -region.cy);

        traceAmoebaPath(pCtx, region.points);
        pCtx.clip();
        drawCoverImage(pCtx, img, cw, ch);

        if (castProgress < 1) {
          pCtx.strokeStyle = `rgba(255, 224, 140, ${(1 - castProgress) * 0.85})`;
          pCtx.lineWidth = 2.4;
          pCtx.stroke();
        }
        pCtx.restore();
      }
    }

    // 2. Draw Fairies & Sparkles on overlay canvas
    if (!this.overlayCtx) return;
    const oCtx = this.overlayCtx;
    oCtx.clearRect(0, 0, this.overlayWidth || 0, this.overlayHeight || 0);

    for (const actor of actors) {
      const localT = elapsed - actor.startDelay;
      if (localT < 0 || localT > timing.flyInSec + timing.castSec + timing.flyOutSec) {
        continue;
      }

      const targetScreenX = rect.left + (actor.region.cx / cw) * rect.width;
      const targetScreenY = rect.top + (actor.region.cy / ch) * rect.height;
      const hoverX = targetScreenX + actor.hoverOffsetX;
      const hoverY = targetScreenY + actor.hoverOffsetY;

      let fx = hoverX;
      let fy = hoverY;
      let alpha = 1;
      let fairyScale = 1;
      let fps = 18;
      let frameIndex = 0;

      if (localT < timing.flyInSec) {
        // PHASE 1: Fast swoop in along curved Bezier arc (scaled by timing.speed)
        const t = easeOutCubic(localT / timing.flyInSec);
        const ctrlX = (actor.entryX + hoverX) * 0.5;
        const ctrlY = Math.min(actor.entryY, hoverY) - 65;
        const inv = 1 - t;
        fx = inv * inv * actor.entryX + 2 * inv * t * ctrlX + t * t * hoverX;
        fy = inv * inv * actor.entryY + 2 * inv * t * ctrlY + t * t * hoverY;
        fps = 18 * timing.speed;
        frameIndex = Math.floor(localT * fps + actor.frameFloat) % 24;
        actor.sparkTimer += dt;
        if (actor.sparkTimer > 0.04) {
          actor.sparkTimer = 0;
          this.emitSparkles(fx, fy, 1, false);
        }
      } else if (localT < timing.flyInSec + timing.castSec) {
        // PHASE 2: Slow graceful wand-casting frames (6..19 at ~7.5 * speed fps)
        const castT = (localT - timing.flyInSec) / timing.castSec;
        fx = hoverX + Math.sin(castT * Math.PI * 2) * 8;
        fy = hoverY + Math.cos(castT * Math.PI * 3) * 6;
        fps = 7.5 * timing.speed;
        const wandFrames = 14;
        frameIndex = 6 + (Math.floor(castT * timing.castSec * fps) % wandFrames);
        fairyScale = 1.06;

        // Stream sparkles from wand toward amoeba piece
        const wandX = fx + (actor.facingRight ? baseSize * 0.24 : -baseSize * 0.24);
        const wandY = fy - baseSize * 0.08;
        if (Math.random() < 0.45 * dtScale) {
          const lerp = Math.random();
          this.emitSparkles(
            wandX + (targetScreenX - wandX) * lerp,
            wandY + (targetScreenY - wandY) * lerp,
            1,
            false
          );
        }
        if (!actor.lockSparkFired && castT > 0.72) {
          actor.lockSparkFired = true;
          this.emitSparkles(targetScreenX, targetScreenY, 12, true);
        }
      } else {
        // PHASE 3: Fast exit flight back out (scaled by timing.speed)
        const outT = easeInCubic((localT - timing.flyInSec - timing.castSec) / timing.flyOutSec);
        const ctrlX = (hoverX + actor.exitX) * 0.5;
        const ctrlY = hoverY - 70;
        const inv = 1 - outT;
        fx = inv * inv * hoverX + 2 * inv * outT * ctrlX + outT * outT * actor.exitX;
        fy = inv * inv * hoverY + 2 * inv * outT * ctrlY + outT * outT * actor.exitY;
        alpha = 1 - outT * 0.65;
        fps = 19 * timing.speed;
        frameIndex = Math.floor(localT * fps + actor.frameFloat) % 24;
        if (Math.random() < 0.35 * dtScale) {
          this.emitSparkles(fx, fy, 1, false);
        }
      }

      if (sprite && sprite.canvas) {
        const crop = getSpriteFrameRect(frameIndex, {
          cols: sprite.cols,
          rows: sprite.rows,
          totalFrames: sprite.totalFrames,
          imageWidth: sprite.width,
          imageHeight: sprite.height,
        });
        const aspect = crop.sw / Math.max(1, crop.sh);
        const drawH = baseSize * fairyScale;
        const drawW = drawH * aspect;

        oCtx.save();
        oCtx.globalAlpha = alpha;
        oCtx.translate(fx, fy);
        if (!actor.facingRight) {
          oCtx.scale(-1, 1);
        }
        oCtx.drawImage(
          sprite.canvas,
          crop.sx,
          crop.sy,
          crop.sw,
          crop.sh,
          -drawW / 2,
          -drawH / 2,
          drawW,
          drawH
        );
        oCtx.restore();
      }
    }

    // Draw twinkling magic dust
    for (const sp of this.sparkles) {
      const progress = sp.life / sp.maxLife;
      const alpha = 1 - progress;
      oCtx.save();
      oCtx.globalAlpha = alpha;
      oCtx.fillStyle = sp.color;
      oCtx.beginPath();
      oCtx.arc(sp.x, sp.y, sp.size * (1 - progress * 0.4), 0, Math.PI * 2);
      oCtx.fill();
      oCtx.restore();
    }
  }
}
