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
    this.loopCurrentTrack = false;

    this.onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
    this.onTrackChange =
      typeof options.onTrackChange === 'function' ? options.onTrackChange : () => {};
    this.userPaused = false;
    this.isPlaying = false;
    this.gestureBound = false;
    this.advancingClip = false;

    this.audio = new Audio();
    this.audio.preload = 'metadata';

    this.audio.addEventListener('ended', () => {
      if (this.loopCurrentTrack) {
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

    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.emitState();
    });

    if (this.tracks.length > 0) {
      this.audio.src = this.tracks[this.currentIndex].src;
    }
    this.emitState();
  }

  handleClipProgress(currentTimeSec) {
    if (!this.clipDurationSec || this.advancingClip || !this.isPlaying) return;

    const fadeWindow = Math.min(1.0, this.clipDurationSec * 0.25);
    const remaining = this.clipDurationSec - currentTimeSec;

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
    if (!this.enabled || this.gestureBound) return;
    this.gestureBound = true;

    const unlock = (event) => {
      if (ignoreSelector && event.target && event.target.closest && event.target.closest(ignoreSelector)) {
        return;
      }
      if (!this.userPaused && !this.isPlaying) {
        this.play().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlock, { once: true, capture: true });
    window.addEventListener('keydown', unlock, { once: true, capture: true });
  }

  async play() {
    if (!this.enabled || !this.tracks.length) return;
    this.userPaused = false;
    this.advancingClip = false;
    this.audio.volume = 1;
    const track = this.getCurrentTrack();
    if (track && !this.audio.src.endsWith(track.src)) {
      this.audio.src = track.src;
    }
    try {
      await this.audio.play();
    } catch {
      // Autoplay blocked until next explicit click
    }
  }

  pause() {
    this.userPaused = true;
    this.audio.pause();
  }

  async toggle() {
    if (!this.enabled || !this.tracks.length) return;
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
  }

  async next(autoPlay = true) {
    if (!this.enabled || !this.tracks.length) return;
    this.advancingClip = false;
    this.currentIndex = (this.currentIndex + 1) % this.tracks.length;
    this.audio.volume = 1;
    this.audio.src = this.tracks[this.currentIndex].src;
    this.emitState();
    this.onTrackChange({
      index: this.currentIndex,
      total: this.tracks.length,
      track: this.getCurrentTrack(),
    });
    if (autoPlay || this.isPlaying) {
      await this.play();
    }
  }

  async playTrackAt(index, { fullSong = false, loop = false, autoPlay = true } = {}) {
    if (!this.enabled || !this.tracks.length) return;
    this.advancingClip = false;
    this.loopCurrentTrack = Boolean(loop);
    this.clipDurationSec = fullSong ? 0 : this.baseClipDurationSec;
    const targetIdx =
      ((Number(index) || 0) % this.tracks.length + this.tracks.length) % this.tracks.length;
    this.currentIndex = targetIdx;
    this.audio.volume = 1;
    this.audio.src = this.tracks[this.currentIndex].src;
    try {
      this.audio.currentTime = 0;
    } catch {
      // Ignore if metadata not loaded yet
    }
    this.emitState();
    if (autoPlay && !this.userPaused) {
      await this.play();
    }
  }

  restoreClipPlayback() {
    this.loopCurrentTrack = false;
    this.clipDurationSec = this.baseClipDurationSec;
    this.advancingClip = false;
    this.audio.volume = 1;
    this.emitState();
  }
}
