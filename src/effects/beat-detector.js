export const SENSITIVITY_PRESETS = {
  low: {
    beatRatio: 1.46,
    beatFluxRatio: 1.65,
    dropRatio: 1.88,
    dropFluxRatio: 2.3,
    minBeatEnergy: 0.22,
    minDropEnergy: 0.38,
    minBeatFlux: 0.05,
    minDropFlux: 0.12,
  },
  medium: {
    beatRatio: 1.3,
    beatFluxRatio: 1.38,
    dropRatio: 1.68,
    dropFluxRatio: 1.9,
    minBeatEnergy: 0.16,
    minDropEnergy: 0.3,
    minBeatFlux: 0.035,
    minDropFlux: 0.09,
  },
  high: {
    beatRatio: 1.18,
    beatFluxRatio: 1.2,
    dropRatio: 1.48,
    dropFluxRatio: 1.6,
    minBeatEnergy: 0.11,
    minDropEnergy: 0.24,
    minBeatFlux: 0.022,
    minDropFlux: 0.065,
  },
};

export function createBeatState() {
  return {
    frames: 0,
    avgEnergy: 0,
    avgFlux: 0,
    prevEnergy: 0,
    lastBeatAt: -Infinity,
    lastDropAt: -Infinity,
  };
}

function averageRange(bins, startIdx, endIdx) {
  const from = Math.max(0, startIdx);
  const to = Math.min(bins.length - 1, endIdx);
  if (to < from) return 0;
  let sum = 0;
  for (let i = from; i <= to; i++) {
    sum += bins[i];
  }
  return sum / ((to - from + 1) * 255);
}

/**
 * Analyze a single FFT frequency magnitude frame (0..255) and return
 * `{ kind: 'drop' | 'beat' | null, energy, flux }` using adaptive baselines.
 */
export function analyzeSpectrumFrame(
  bins,
  state,
  {
    nowMs = 0,
    sampleRate = 48000,
    fftSize = 1024,
    sensitivity = 'medium',
    beatCooldownMs = 450,
    dropCooldownMs = 2500,
    warmupFrames = 16,
  } = {}
) {
  if (!bins || !bins.length || !state) {
    return { kind: null, energy: 0, flux: 0 };
  }

  const binHz = Math.max(1, sampleRate / Math.max(32, fftSize));
  const bassStart = Math.max(1, Math.floor(40 / binHz));
  const bassEnd = Math.max(bassStart, Math.ceil(180 / binHz));
  const midStart = bassEnd + 1;
  const midEnd = Math.max(midStart, Math.ceil(450 / binHz));

  const bass = averageRange(bins, bassStart, bassEnd);
  const mid = averageRange(bins, midStart, midEnd);
  const energy = bass * 0.72 + mid * 0.28;
  const flux = Math.max(0, energy - state.prevEnergy);

  const preset = SENSITIVITY_PRESETS[sensitivity] || SENSITIVITY_PRESETS.medium;
  let kind = null;

  if (state.frames >= warmupFrames) {
    const canDrop = nowMs - state.lastDropAt >= dropCooldownMs;
    const canBeat = nowMs - state.lastBeatAt >= beatCooldownMs;

    const isDrop =
      canDrop &&
      energy >= Math.max(preset.minDropEnergy, state.avgEnergy * preset.dropRatio) &&
      flux >= Math.max(preset.minDropFlux, state.avgFlux * preset.dropFluxRatio);

    if (isDrop) {
      kind = 'drop';
      state.lastDropAt = nowMs;
      state.lastBeatAt = nowMs;
    } else {
      const isBeat =
        canBeat &&
        energy >= Math.max(preset.minBeatEnergy, state.avgEnergy * preset.beatRatio) &&
        flux >= Math.max(preset.minBeatFlux, state.avgFlux * preset.beatFluxRatio);
      if (isBeat) {
        kind = 'beat';
        state.lastBeatAt = nowMs;
      }
    }
  }

  const alpha = state.frames < warmupFrames ? 0.14 : 0.06;
  state.avgEnergy = state.frames === 0 ? energy : state.avgEnergy * (1 - alpha) + energy * alpha;
  state.avgFlux = state.frames === 0 ? flux : state.avgFlux * (1 - alpha) + flux * alpha;
  state.prevEnergy = energy;
  state.frames += 1;

  return { kind, energy, flux };
}

export class BeatDetector {
  constructor({
    getAnalyser,
    sensitivity = 'medium',
    enabled = true,
    reducedMotion = false,
    beatCooldownMs = 450,
    dropCooldownMs = 2500,
    onBeat,
  } = {}) {
    this.getAnalyser = typeof getAnalyser === 'function' ? getAnalyser : () => null;
    this.sensitivity = SENSITIVITY_PRESETS[sensitivity] ? sensitivity : 'medium';
    this.enabled = Boolean(enabled);
    this.reducedMotion = Boolean(reducedMotion);
    this.beatCooldownMs = beatCooldownMs;
    this.dropCooldownMs = dropCooldownMs;
    this.onBeat = typeof onBeat === 'function' ? onBeat : () => {};

    this.state = createBeatState();
    this.bins = null;
    this.rafId = null;
    this.running = false;

    this.visibilityHandler = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.reset();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  reset() {
    this.state = createBeatState();
  }

  setSensitivity(sensitivity) {
    this.sensitivity = SENSITIVITY_PRESETS[sensitivity] ? sensitivity : 'medium';
  }

  start() {
    if (!this.enabled || this.reducedMotion || this.running) return;
    if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') return;
    this.running = true;
    this.tick();
  }

  stop() {
    this.running = false;
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  tick() {
    if (!this.running) return;
    const analyser = this.getAnalyser();
    if (analyser && (typeof document === 'undefined' || !document.hidden)) {
      const count = analyser.frequencyBinCount || 512;
      if (!this.bins || this.bins.length !== count) {
        this.bins = new Uint8Array(count);
      }
      analyser.getByteFrequencyData(this.bins);
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const result = analyzeSpectrumFrame(this.bins, this.state, {
        nowMs,
        sampleRate: (analyser.context && analyser.context.sampleRate) || 48000,
        fftSize: analyser.fftSize || count * 2,
        sensitivity: this.sensitivity,
        beatCooldownMs: this.beatCooldownMs,
        dropCooldownMs: this.dropCooldownMs,
      });
      if (result.kind) {
        this.onBeat(result);
      }
    }
    this.rafId = requestAnimationFrame(() => this.tick());
  }

  destroy() {
    this.stop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
  }
}
