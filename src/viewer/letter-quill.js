function tokenizeTextSegments(text) {
  return String(text || '').split(/(\s+)/);
}

export function populateInkSpans(containerEl, text, immediate) {
  if (!containerEl) return [];
  containerEl.textContent = '';
  const clean = String(text || '');
  if (!clean) return [];

  const spans = [];
  const tokens = tokenizeTextSegments(clean);

  for (const token of tokens) {
    if (!token) continue;

    if (/^\s+$/.test(token)) {
      if (token.includes('\n')) {
        const lines = token.split('\n');
        for (let i = 0; i < lines.length - 1; i++) {
          containerEl.appendChild(document.createElement('br'));
        }
        const tail = lines[lines.length - 1];
        if (tail) {
          containerEl.appendChild(document.createTextNode(tail));
        }
      } else {
        containerEl.appendChild(document.createTextNode(token));
      }
      continue;
    }

    const wordEl = document.createElement('span');
    wordEl.className = 'ink-word';
    for (const ch of Array.from(token)) {
      const charEl = document.createElement('span');
      charEl.className = immediate ? 'ink-char is-inked' : 'ink-char';
      charEl.textContent = ch;
      wordEl.appendChild(charEl);
      spans.push(charEl);
    }
    containerEl.appendChild(wordEl);
  }

  return spans;
}

export class LetterQuillController {
  constructor({
    scrollEl,
    paperEl,
    handEl,
    waxSealBtn,
    replayBtn,
    wishesEl,
    personalMsgEl,
    fromEl,
    reducedMotion = false,
  }) {
    this.scrollEl = scrollEl;
    this.paperEl = paperEl;
    this.handEl = handEl;
    this.waxSealBtn = waxSealBtn;
    this.replayBtn = replayBtn;
    this.wishesEl = wishesEl;
    this.personalMsgEl = personalMsgEl;
    this.fromEl = fromEl;
    this.reducedMotion = Boolean(reducedMotion);

    this.charSpans = [];
    this.shouldAnimate = false;
    this.style = 'parchment';
    this.isWriting = false;
    this.hasOpened = false;

    this._rafId = null;
    this._phaseTimer = null;
    this._hideHandTimer = null;
    this._isUnrolling = false;
    this._unrollCleanup = null;
    this._handX = 24;
    this._handY = 24;

    this._bindEvents();
  }

  _bindEvents() {
    if (this.paperEl) {
      this.paperEl.addEventListener('click', () => {
        if (this.isWriting || this._isUnrolling || this._phaseTimer !== null) {
          this.completeImmediately();
        }
      });
    }

    if (this.waxSealBtn) {
      this.waxSealBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (this.scrollEl && this.scrollEl.classList.contains('is-rolled')) {
          this._unrollNow();
        }
      });
    }

    if (this.replayBtn) {
      this.replayBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.replay();
      });
    }
  }

  _clearTimers() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._phaseTimer !== null) {
      window.clearTimeout(this._phaseTimer);
      this._phaseTimer = null;
    }
    if (this._hideHandTimer !== null) {
      window.clearTimeout(this._hideHandTimer);
      this._hideHandTimer = null;
    }
    if (typeof this._unrollCleanup === 'function') {
      this._unrollCleanup();
    }
    this._isUnrolling = false;
  }

  _syncUnrollMetric() {
    if (!this.scrollEl || !this.paperEl) return;
    const width = this.paperEl.offsetWidth || 320;
    const half = Math.max(40, Math.round(width / 2));
    this.scrollEl.style.setProperty('--unroll-half', `${half}px`);
  }

  configure({
    style = 'parchment',
    animated = true,
    handSize = 104,
    wishes = '',
    personalMessage = '',
    from = '',
  }) {
    this._clearTimers();
    this.isWriting = false;
    this.style = style;

    const cleanSize = Math.min(200, Math.max(56, Math.round(Number(handSize) || 104)));
    if (this.scrollEl) {
      this.scrollEl.style.setProperty('--letter-hand-size', `${cleanSize}px`);
    }

    const totalLen = String(wishes || '').length + String(personalMessage || '').length + String(from || '').length;
    this.shouldAnimate =
      Boolean(animated) && !this.reducedMotion && style !== 'minimal' && totalLen > 0;

    const immediate = !this.shouldAnimate;
    this.charSpans = [
      ...populateInkSpans(this.wishesEl, wishes, immediate),
      ...populateInkSpans(this.personalMsgEl, personalMessage, immediate),
      ...populateInkSpans(this.fromEl, from, immediate),
    ];

    if (this.handEl) {
      this.handEl.classList.remove('is-writing');
      this.handEl.hidden = true;
    }

    if (this.waxSealBtn) {
      this.waxSealBtn.hidden = !this.shouldAnimate;
    }

    if (this.replayBtn) {
      this.replayBtn.hidden = !this.shouldAnimate;
    }

    if (this.scrollEl) {
      this.scrollEl.dataset.style = style;
      if (this.shouldAnimate && !this.hasOpened) {
        this._syncUnrollMetric();
        this.scrollEl.classList.add('is-rolled');
      } else {
        this.scrollEl.classList.remove('is-rolled');
      }
    }
  }

  playReveal() {
    this.hasOpened = true;
    if (!this.shouldAnimate || !this.scrollEl) {
      this.completeImmediately();
      return;
    }

    this._clearTimers();
    this._syncUnrollMetric();
    this._isUnrolling = true;
    this.scrollEl.classList.add('is-rolled');
    this._rafId = window.requestAnimationFrame(() => {
      this._rafId = window.requestAnimationFrame(() => {
        this._rafId = null;
        this._unrollNow();
      });
    });
  }

  _unrollNow() {
    if (!this.scrollEl) return;
    this._clearTimers();
    this._syncUnrollMetric();
    this._isUnrolling = true;
    this.scrollEl.classList.remove('is-rolled');

    let finished = false;
    const finishUnroll = () => {
      if (finished) return;
      finished = true;
      if (typeof this._unrollCleanup === 'function') {
        this._unrollCleanup();
      }
      this._isUnrolling = false;
      this.startWriting();
    };

    const fallbackTimer = window.setTimeout(finishUnroll, 1060);
    const onTransitionEnd = (event) => {
      if (event.target === this.paperEl && event.propertyName === 'clip-path') {
        finishUnroll();
      }
    };

    if (this.paperEl) {
      this.paperEl.addEventListener('transitionend', onTransitionEnd);
    }

    this._unrollCleanup = () => {
      if (this.paperEl) {
        this.paperEl.removeEventListener('transitionend', onTransitionEnd);
      }
      window.clearTimeout(fallbackTimer);
      this._unrollCleanup = null;
    };
  }

  replay() {
    if (!this.shouldAnimate || !this.scrollEl) return;
    this._clearTimers();
    this.isWriting = false;

    if (this.paperEl) {
      this.paperEl.scrollTop = 0;
    }

    for (const span of this.charSpans) {
      span.classList.remove('is-inked');
    }

    if (this.handEl) {
      this.handEl.classList.remove('is-writing');
      this.handEl.hidden = true;
    }

    this._syncUnrollMetric();
    this.scrollEl.classList.add('is-rolled');

    this._phaseTimer = window.setTimeout(() => {
      this._unrollNow();
    }, 780);
  }

  startWriting() {
    this._clearTimers();
    if (!this.charSpans.length || !this.paperEl || !this.handEl) {
      this.completeImmediately();
      return;
    }

    for (const span of this.charSpans) {
      span.classList.remove('is-inked');
    }

    const totalChars = this.charSpans.length;
    const durationMs = Math.min(6200, Math.max(2100, totalChars * 25));
    const startTime = performance.now();

    this.paperEl.scrollTop = 0;
    this.isWriting = true;
    this.handEl.hidden = false;

    const stageEl0 = this.handEl.offsetParent || this.paperEl.parentElement;
    const stageRect0 = stageEl0 ? stageEl0.getBoundingClientRect() : this.paperEl.getBoundingClientRect();
    const firstRect = this.charSpans[0].getBoundingClientRect();
    this._handX = Math.max(8, firstRect.left - stageRect0.left);
    this._handY = Math.max(12, firstRect.top - stageRect0.top + firstRect.height * 0.72);

    this.handEl.style.transform = `translate3d(${this._handX.toFixed(1)}px, ${this._handY.toFixed(1)}px, 0)`;
    window.requestAnimationFrame(() => {
      if (this.handEl && this.isWriting) {
        this.handEl.classList.add('is-writing');
      }
    });

    let lastInkedIndex = -1;

    const tick = (now) => {
      if (!this.isWriting) return;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const targetIndex = Math.min(totalChars - 1, Math.floor(progress * totalChars));

      while (lastInkedIndex < targetIndex) {
        lastInkedIndex += 1;
        this.charSpans[lastInkedIndex].classList.add('is-inked');
      }

      const activeSpan = this.charSpans[Math.max(0, targetIndex)];
      if (this.paperEl.scrollHeight > this.paperEl.clientHeight + 2) {
        const paperRectNow = this.paperEl.getBoundingClientRect();
        const spanRectNow = activeSpan.getBoundingClientRect();
        const bottomMargin = 44;
        if (spanRectNow.bottom > paperRectNow.bottom - bottomMargin) {
          this.paperEl.scrollTop += spanRectNow.bottom - (paperRectNow.bottom - bottomMargin);
        } else if (spanRectNow.top < paperRectNow.top + 28) {
          this.paperEl.scrollTop = Math.max(
            0,
            this.paperEl.scrollTop - (paperRectNow.top + 28 - spanRectNow.top)
          );
        }
      }

      const stageEl = this.handEl.offsetParent || this.paperEl.parentElement;
      const stageRect = stageEl ? stageEl.getBoundingClientRect() : this.paperEl.getBoundingClientRect();
      const charRect = activeSpan.getBoundingClientRect();
      const targetX = charRect.right - stageRect.left + 1;
      const targetY = charRect.top - stageRect.top + charRect.height * 0.74;

      const dist = Math.hypot(targetX - this._handX, targetY - this._handY);
      const followRate = dist > 48 ? 0.24 : 0.42;
      this._handX += (targetX - this._handX) * followRate;
      this._handY += (targetY - this._handY) * followRate;

      // Cursive wrist nib bobbing while writing, calm lift on carriage jump
      const waveY = dist > 48 ? -7 : Math.sin(elapsed * 0.036) * 2.6;
      const waveX = Math.cos(elapsed * 0.024) * 1.4;
      const wristTilt = Math.sin(elapsed * 0.028) * 3.2;

      this.handEl.style.transform = `translate3d(${(this._handX + waveX).toFixed(1)}px, ${(
        this._handY + waveY
      ).toFixed(1)}px, 0) rotate(${wristTilt.toFixed(1)}deg)`;

      if (progress < 1) {
        this._rafId = window.requestAnimationFrame(tick);
      } else {
        this.isWriting = false;
        this._rafId = null;
        this.handEl.style.transform = `translate3d(${(this._handX + 28).toFixed(1)}px, ${(
          this._handY - 24
        ).toFixed(1)}px, 0) rotate(-8deg)`;
        this.handEl.classList.remove('is-writing');
        this._hideHandTimer = window.setTimeout(() => {
          if (this.handEl && !this.isWriting) {
            this.handEl.hidden = true;
          }
        }, 260);
      }
    };

    this._rafId = window.requestAnimationFrame(tick);
  }

  completeImmediately() {
    this._clearTimers();
    this.isWriting = false;
    for (const span of this.charSpans) {
      span.classList.add('is-inked');
    }
    if (this.scrollEl) {
      this.scrollEl.classList.remove('is-rolled');
    }
    if (this.handEl) {
      this.handEl.classList.remove('is-writing');
      this.handEl.hidden = true;
    }
  }
}
