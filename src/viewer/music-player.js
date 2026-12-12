import { formatTrackTitle } from '../shared/config-utils.js';

export class MusicPlayer {
  constructor(options = {}) {
    const rawFiles = Array.isArray(options.tracks) ? options.tracks : [];
    this.tracks = rawFiles.map((fileName) => {
      const encodedPath = String(fileName || '')
        .split('/')
        .filter(Boolean)
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      return {
        fileName,
        title: formatTrackTitle(fileName),
        src: `/user-data/music/${encodedPath}`,
      };
    });

    this.enabled = options.enabled !== false && this.tracks.length > 0;
    this.currentIndex =
      this.tracks.length > 0
        ? ((Number(options.startTrackIndex) || 0) % this.tracks.length + this.tracks.length) %
          this.tracks.length
        : 0;

    const rawClip = options.clipDurationSec;
    this.baseClipDurationSec = Math.max(
      0,
      Number.isFinite(Number(rawClip)) ? Number(rawClip) : 10
    );
    this.clipDurationSec = this.baseClipDurationSec;
    this.clipStartOffsetSec = 0;
    this.loopCurrentTrack = false;

    this.onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
    this.onTrackChange =
      typeof options.onTrackChange === 'function' ? options.onTrackChange : () => {};
    this.userPaused = false;
    this.isPlaying = false;
    this.gestureBound = false;
    this._cleanupGesture = null;
    this.advancingClip = false;
    this.consecutiveErrors = 0;
    this.playToken = 0;
    this.audioCtx = null;
    this.mediaSource = null;
    this.analyser = null;
    this.audioGraphFailed = false;

    this.audio = new Audio();
    this.audio.preload = 'metadata';

    this.audio.addEventListener('ended', () => {
      if (this.loopCurrentTrack) {
        this.clipStartOffsetSec = 0;
        this.audio.currentTime = 0;
        this.play().catch(() => {});
        return;
      }
      this.next(true);
    });

    this.audio.addEventListener('timeupdate', () => {
      this.handleClipProgress(this.audio.currentTime);
    });

    this.audio.addEventListener('play', () => {
      this.isPlaying = true;
      this.emitState();
    });

    this.audio.addEventListener('playing', () => {
      this.consecutiveErrors = 0;
    });

    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.emitState();
    });

    this.audio.addEventListener('error', () => {
      this.isPlaying = false;
      this.advancingClip = false;
      this.consecutiveErrors += 1;
      if (!this.enabled || this.tracks.length === 0) return;
      if (this.consecutiveErrors >= this.tracks.length) {
        this.emitState();
        return;
      }
      if (!this.userPaused) {
        this.next(true);
      } else {
        this.emitState();
      }
    });

    if (this.tracks.length > 0) {
      this.audio.src = this.tracks[this.currentIndex].src;
    }
    this.emitState();
  }

  handleClipProgress(currentTimeSec) {
    if (!this.clipDurationSec || this.advancingClip || !this.isPlaying) return;

    const elapsed = Math.max(0, currentTimeSec - this.clipStartOffsetSec);
    const fadeWindow = Math.min(1.0, this.clipDurationSec * 0.25);
    const remaining = this.clipDurationSec - elapsed;

    if (remaining <= 0) {
      this.advancingClip = true;
      this.next(true);
      return;
    }

    if (remaining < fadeWindow && fadeWindow > 0) {
      this.audio.volume = Math.max(0.05, Math.min(1, remaining / fadeWindow));
    } else if (this.audio.volume !== 1) {
      this.audio.volume = 1;
    }
  }

  getCurrentTrack() {
    return this.tracks[this.currentIndex] || null;
  }

  ensureAudioGraph() {
    if (this.analyser) {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.analyser;
    }
    if (this.audioGraphFailed || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      this.audioGraphFailed = true;
      return null;
    }
    try {
      this.audioCtx = new AudioCtx();
      this.mediaSource = this.audioCtx.createMediaElementSource(this.audio);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.65;
      this.mediaSource.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.analyser;
    } catch {
      this.audioGraphFailed = true;
      return null;
    }
  }

  getAnalyserNode() {
    return this.analyser;
  }

  emitState() {
    this.onChange({
      enabled: this.enabled,
      isPlaying: this.isPlaying,
      index: this.currentIndex,
      total: this.tracks.length,
      clipDurationSec: this.clipDurationSec,
      track: this.getCurrentTrack(),
    });
  }

  bindFirstGesture(ignoreSelector) {
    if (!this.enabled || this.gestureBound || this.userPaused || this.isPlaying) return;
    this.gestureBound = true;

    const cleanup = () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
      this.gestureBound = false;
      this._cleanupGesture = null;
    };

    const unlock = async (event) => {
      if (this.userPaused || this.isPlaying) {
        cleanup();
        return;
      }
      if (
        ignoreSelector &&
        event.target &&
        event.target.closest &&
        event.target.closest(ignoreSelector)
      ) {
        return;
      }
      const started = await this.play();
      if (started || this.userPaused || this.isPlaying) {
        cleanup();
      }
    };

    this._cleanupGesture = cleanup;
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
  }

  async play() {
    if (!this.enabled || !this.tracks.length) return false;
    this.userPaused = false;
    this.audio.volume = 1;
    const track = this.getCurrentTrack();
    if (track && !this.audio.src.endsWith(track.src)) {
      this.audio.src = track.src;
    }
    const token = ++this.playToken;
    this.ensureAudioGraph();
    try {
      await this.audio.play();
      this.consecutiveErrors = 0;
      if (this._cleanupGesture) {
        this._cleanupGesture();
      }
      return true;
    } catch {
      // Autoplay blocked until next explicit click
      return false;
    } finally {
      if (this.playToken === token) {
        this.advancingClip = false;
      }
    }
  }

  pause() {
    this.userPaused = true;
    if (this._cleanupGesture) {
      this._cleanupGesture();
    }
    this.audio.pause();
  }

  async toggle() {
    if (!this.enabled || !this.tracks.length) return;
    if (this.isPlaying) {
      this.pause();
    } else {
      this.consecutiveErrors = 0;
      await this.play();
    }
  }

  async next(autoPlay = true) {
    if (!this.enabled || !this.tracks.length) return;
    const shouldPlay = Boolean(autoPlay || this.isPlaying);
    this.advancingClip = true;
    this.clipStartOffsetSec = 0;
    this.currentIndex = (this.currentIndex + 1) % this.tracks.length;
    this.audio.pause();
    this.isPlaying = false;
    this.audio.volume = 1;
    this.audio.src = this.tracks[this.currentIndex].src;
    this.audio.load();
    this.emitState();
    this.onTrackChange({
      index: this.currentIndex,
      total: this.tracks.length,
      track: this.getCurrentTrack(),
    });
    if (shouldPlay) {
      await this.play();
    } else {
      this.advancingClip = false;
    }
  }

  async playTrackAt(index, { fullSong = false, loop = false, autoPlay = true } = {}) {
    if (!this.enabled || !this.tracks.length) return;
    const shouldPlay = Boolean(autoPlay && !this.userPaused);
    this.advancingClip = shouldPlay;
    this.clipStartOffsetSec = 0;
    this.consecutiveErrors = 0;
    this.loopCurrentTrack = Boolean(loop);
    this.clipDurationSec = fullSong ? 0 : this.baseClipDurationSec;
    const targetIdx =
      ((Number(index) || 0) % this.tracks.length + this.tracks.length) % this.tracks.length;
    this.currentIndex = targetIdx;
    this.audio.pause();
    this.isPlaying = false;
    this.audio.volume = 1;
    this.audio.src = this.tracks[this.currentIndex].src;
    this.audio.load();
    try {
      this.audio.currentTime = 0;
    } catch {
      // Ignore if metadata not loaded yet
    }
    this.emitState();
    if (shouldPlay) {
      await this.play();
    } else {
      this.advancingClip = false;
    }
  }

  setClipMode({ fullSong = false, loop = false } = {}) {
    this.loopCurrentTrack = Boolean(loop);
    this.clipDurationSec = fullSong ? 0 : this.baseClipDurationSec;
    this.advancingClip = false;
    this.audio.volume = 1;
    if (!fullSong) {
      this.clipStartOffsetSec = Number.isFinite(this.audio.currentTime)
        ? this.audio.currentTime
        : 0;
    }
    this.emitState();
    if (!this.isPlaying && !this.userPaused) {
      this.play().catch(() => {});
    }
  }

  restoreClipPlayback() {
    this.loopCurrentTrack = false;
    this.clipDurationSec = this.baseClipDurationSec;
    this.clipStartOffsetSec = Number.isFinite(this.audio.currentTime)
      ? this.audio.currentTime
      : 0;
    this.advancingClip = false;
    this.audio.volume = 1;
    this.emitState();
  }
}
