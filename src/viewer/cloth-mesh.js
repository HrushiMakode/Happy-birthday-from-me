const VERTEX_SHADER = `
  attribute vec3 aPosition;
  attribute vec2 aTexCoord;
  attribute vec3 aNormal;

  varying vec2 vTexCoord;
  varying vec3 vNormal;
  varying float vZ;

  void main() {
    vTexCoord = aTexCoord;
    vNormal = aNormal;
    vZ = aPosition.z;
    // Slight perspective pinch projection
    float scale = 1.0 / (1.0 - clamp(aPosition.z, -0.35, 0.35) * 0.32);
    gl_Position = vec4(aPosition.xy * scale, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform sampler2D uTexture;

  varying vec2 vTexCoord;
  varying vec3 vNormal;
  varying float vZ;

  void main() {
    vec4 color = texture2D(uTexture, vTexCoord);
    if (color.a <= 0.005) {
      discard;
    }
    vec3 lightDir = normalize(vec3(-0.35, 0.45, 0.82));
    float diff = dot(normalize(vNormal), lightDir);
    float restDiff = dot(vec3(0.0, 0.0, 1.0), lightDir);
    float shade = clamp(1.0 + (diff - restDiff) * 0.55 + vZ * 0.45, 0.68, 1.28);
    gl_FragColor = vec4(clamp(color.rgb * shade, 0.0, 1.0), color.a);
  }
`;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProbeProgram(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return false;
  }
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  const ok = Boolean(gl.getProgramParameter(program, gl.LINK_STATUS));
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  gl.deleteProgram(program);
  return ok;
}

function canInitWebGL() {
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true }) ||
      probe.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return false;
    const ok = createProbeProgram(gl);
    const loseExt = gl.getExtension('WEBGL_lose_context');
    if (loseExt) loseExt.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export class ClothMeshController {
  constructor({ canvas, config = {}, reducedMotion = false }) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(reducedMotion);
    this.config = {
      enabled: config.enabled !== false,
      gridSize: Math.min(48, Math.max(12, Number(config.gridSize) || 32)),
      stiffness: clamp(Number(config.stiffness) || 0.24, 0.05, 0.6),
      damping: clamp(Number(config.damping) || 0.9, 0.7, 0.98),
      pinchRadius: clamp(Number(config.pinchRadius) || 0.28, 0.12, 0.65),
    };

    this.gl = null;
    this.program = null;
    this.texture = null;
    this.sourceCanvas = null;
    this.textureDirty = false;
    this.rafId = null;
    this.contextLost = false;
    this.lastSize = null;
    this.lastFrameTime = null;
    this.prevDt = 1 / 60;
    this.posBufferCapacity = 0;
    this.normBufferCapacity = 0;

    this.N = this.config.gridSize;
    this.vertsCount = (this.N + 1) * (this.N + 1);
    this.positions = new Float32Array(this.vertsCount * 3);
    this.oldPositions = new Float32Array(this.vertsCount * 3);
    this.restPositions = new Float32Array(this.vertsCount * 2);
    this.normals = new Float32Array(this.vertsCount * 3);
    this.texCoords = new Float32Array(this.vertsCount * 2);
    this.pinned = new Uint8Array(this.vertsCount);

    this.grab = {
      active: false,
      startX: 0,
      startY: 0,
      curX: 0,
      curY: 0,
      pinchZ: 0.16,
      squeeze: 0,
    };

    this.initMeshData();

    if (this.config.enabled && this.canvas) {
      this.initWebGL();
      if (this.gl) {
        this.bindContextEvents();
        this.bindPointerEvents();
      }
    }
  }

  isActive() {
    return Boolean(
      this.config.enabled &&
        this.gl &&
        this.program &&
        !this.contextLost &&
        !this.gl.isContextLost()
    );
  }

  initMeshData() {
    const N = this.N;
    const indices = [];

    for (let iy = 0; iy <= N; iy++) {
      const v = iy / N;
      const ry = 1 - v * 2;
      for (let ix = 0; ix <= N; ix++) {
        const u = ix / N;
        const rx = u * 2 - 1;
        const idx = iy * (N + 1) + ix;

        this.restPositions[idx * 2] = rx;
        this.restPositions[idx * 2 + 1] = ry;

        this.positions[idx * 3] = rx;
        this.positions[idx * 3 + 1] = ry;
        this.positions[idx * 3 + 2] = 0;

        this.oldPositions[idx * 3] = rx;
        this.oldPositions[idx * 3 + 1] = ry;
        this.oldPositions[idx * 3 + 2] = 0;

        this.texCoords[idx * 2] = u;
        this.texCoords[idx * 2 + 1] = v;

        this.normals[idx * 3] = 0;
        this.normals[idx * 3 + 1] = 0;
        this.normals[idx * 3 + 2] = 1;

        const isCorner = (ix === 0 || ix === N) && (iy === 0 || iy === N);
        this.pinned[idx] = isCorner ? 1 : 0;
      }
    }

    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const a = iy * (N + 1) + ix;
        const b = a + 1;
        const c = a + (N + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    this.indices = new Uint16Array(indices);
  }

  initWebGL({ skipProbe = false } = {}) {
    if (!skipProbe && !canInitWebGL()) {
      return;
    }

    const gl =
      this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true }) ||
      this.canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });

    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.useProgram(program);

    this.posBuffer = gl.createBuffer();
    this.normBuffer = gl.createBuffer();
    this.uvBuffer = gl.createBuffer();
    this.idxBuffer = gl.createBuffer();
    this.posBufferCapacity = 0;
    this.normBufferCapacity = 0;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.texCoords, gl.STATIC_DRAW);
    const uvLoc = gl.getAttribLocation(program, 'aTexCoord');
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indices, gl.STATIC_DRAW);

    this.posLoc = gl.getAttribLocation(program, 'aPosition');
    this.normLoc = gl.getAttribLocation(program, 'aNormal');

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    this.gl = gl;
    this.program = program;
    this.texture = texture;
  }

  bindContextEvents() {
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.grab.active = false;
      this.lastFrameTime = null;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    });

    this.canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.posBufferCapacity = 0;
      this.normBufferCapacity = 0;
      this.initWebGL({ skipProbe: true });
      if (!this.isActive()) return;
      if (this.lastSize) {
        this.syncSize(this.lastSize.cssWidth, this.lastSize.cssHeight, this.lastSize.dpr);
      } else {
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      }
      if (this.sourceCanvas) {
        this.textureDirty = true;
        this.ensureLoop();
      }
    });
  }

  syncSize(cssWidth, cssHeight, dpr) {
    this.lastSize = { cssWidth, cssHeight, dpr };
    if (!this.canvas || !this.gl || this.contextLost || this.gl.isContextLost()) return;
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  updateSourceTexture(sourceCanvas) {
    this.sourceCanvas = sourceCanvas;
    this.textureDirty = true;
    this.ensureLoop();
  }

  clientToNdc(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / Math.max(1, rect.height)) * 2;
    return { x: clamp(nx, -1.2, 1.2), y: clamp(ny, -1.2, 1.2) };
  }

  bindPointerEvents() {
    let activePointerId = null;
    let initialPinchDist = 0;

    // Mouse drag -> pinch & pull cloth
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.reducedMotion || e.pointerType === 'touch') return;
      activePointerId = e.pointerId;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic or unsupported pointer capture errors
      }
      const pt = this.clientToNdc(e.clientX, e.clientY);
      this.grab.active = true;
      this.grab.startX = pt.x;
      this.grab.startY = pt.y;
      this.grab.curX = pt.x;
      this.grab.curY = pt.y;
      this.grab.pinchZ = 0.16;
      this.grab.squeeze = 0.15;
      this.ensureLoop();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.grab.active || e.pointerId !== activePointerId) return;
      const pt = this.clientToNdc(e.clientX, e.clientY);
      this.grab.curX = pt.x;
      this.grab.curY = pt.y;
      this.ensureLoop();
    });

    const endMouseGrab = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      this.grab.active = false;
      this.ensureLoop();
    };
    this.canvas.addEventListener('pointerup', endMouseGrab);
    this.canvas.addEventListener('pointercancel', endMouseGrab);

    // Touch: 2-finger pinch pulls cloth (1-finger swipe stays free to swap photos)
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.reducedMotion || e.touches.length !== 2) return;
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        const pt = this.clientToNdc(midX, midY);
        initialPinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        this.grab.active = true;
        this.grab.startX = pt.x;
        this.grab.startY = pt.y;
        this.grab.curX = pt.x;
        this.grab.curY = pt.y;
        this.grab.pinchZ = 0.2;
        this.grab.squeeze = 0;
        this.ensureLoop();
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (!this.grab.active || e.touches.length !== 2) return;
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        const pt = this.clientToNdc(midX, midY);
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        this.grab.curX = pt.x;
        this.grab.curY = pt.y;
        this.grab.squeeze = clamp((initialPinchDist - dist) / 180, -0.35, 0.55);
        this.ensureLoop();
      },
      { passive: false }
    );

    const endTouchPinch = (e) => {
      if (e.touches.length < 2 && this.grab.active) {
        this.grab.active = false;
        this.grab.squeeze = 0;
        this.ensureLoop();
      }
    };
    this.canvas.addEventListener('touchend', endTouchPinch);
    this.canvas.addEventListener('touchcancel', endTouchPinch);
  }

  stepPhysics(dt = 1 / 60) {
    const N = this.N;
    const safeDt = clamp(Number(dt) || 1 / 60, 0.001, 0.05);
    const dtScale = safeDt * 60;
    const dtScaleSq = dtScale * dtScale;
    const prevDt = clamp(this.prevDt || 1 / 60, 0.001, 0.05);
    const velTimeRatio = safeDt / prevDt;
    this.prevDt = safeDt;

    const damping = Math.pow(this.config.damping, dtScale);
    const stiffness = this.config.stiffness;
    const pinchRadius = this.config.pinchRadius;
    const restSpacing = 2 / N;
    const relaxScale = Math.min(1, dtScale);

    let maxEnergy = 0;

    // 1. Verlet integration + anchor return + active pinch/grab force
    for (let iy = 0; iy <= N; iy++) {
      for (let ix = 0; ix <= N; ix++) {
        const idx = iy * (N + 1) + ix;
        if (this.pinned[idx]) continue;

        const i3 = idx * 3;
        const i2 = idx * 2;
        const x = this.positions[i3];
        const y = this.positions[i3 + 1];
        const z = this.positions[i3 + 2];

        const vx = (x - this.oldPositions[i3]) * velTimeRatio * damping;
        const vy = (y - this.oldPositions[i3 + 1]) * velTimeRatio * damping;
        const vz = (z - this.oldPositions[i3 + 2]) * velTimeRatio * damping;

        this.oldPositions[i3] = x;
        this.oldPositions[i3 + 1] = y;
        this.oldPositions[i3 + 2] = z;

        const rx = this.restPositions[i2];
        const ry = this.restPositions[i2 + 1];

        const isEdge = ix === 0 || ix === N || iy === 0 || iy === N;
        const anchor = (isEdge ? Math.min(0.65, stiffness * 1.8) : stiffness * 0.42) * dtScaleSq;

        let nx = x + vx + (rx - x) * anchor;
        let ny = y + vy + (ry - y) * anchor;
        let nz = z + vz + (0 - z) * (stiffness * 0.65) * dtScaleSq;

        if (this.grab.active) {
          const dxRest = rx - this.grab.startX;
          const dyRest = ry - this.grab.startY;
          const dist = Math.hypot(dxRest, dyRest);
          if (dist < pinchRadius) {
            const t = 1 - dist / pinchRadius;
            const falloff = t * t * (3 - 2 * t);
            const targetX = rx + (this.grab.curX - this.grab.startX) - dxRest * this.grab.squeeze;
            const targetY = ry + (this.grab.curY - this.grab.startY) - dyRest * this.grab.squeeze;
            const xyBlend = 1 - Math.pow(1 - falloff * 0.72, dtScale);
            const zBlend = 1 - Math.pow(1 - 0.55, dtScale);
            nx += (targetX - nx) * xyBlend;
            ny += (targetY - ny) * xyBlend;
            nz += (this.grab.pinchZ * falloff - nz) * zBlend;
          }
        }

        this.positions[i3] = nx;
        this.positions[i3 + 1] = ny;
        this.positions[i3 + 2] = nz;
      }
    }

    // 2. Structural neighbor spring relaxation (creates continuous cloth folds)
    const iterations = 3;
    for (let iter = 0; iter < iterations; iter++) {
      for (let iy = 0; iy <= N; iy++) {
        for (let ix = 0; ix <= N; ix++) {
          const idx = iy * (N + 1) + ix;
          const i3 = idx * 3;

          if (ix < N) {
            const right = idx + 1;
            const r3 = right * 3;
            const dx = this.positions[r3] - this.positions[i3];
            const dy = this.positions[r3 + 1] - this.positions[i3 + 1];
            const dz = this.positions[r3 + 2] - this.positions[i3 + 2];
            const d = Math.hypot(dx, dy, dz) || 1e-6;
            const diff = ((d - restSpacing) / d) * 0.36 * relaxScale;
            if (!this.pinned[idx]) {
              this.positions[i3] += dx * diff;
              this.positions[i3 + 1] += dy * diff;
              this.positions[i3 + 2] += dz * diff;
            }
            if (!this.pinned[right]) {
              this.positions[r3] -= dx * diff;
              this.positions[r3 + 1] -= dy * diff;
              this.positions[r3 + 2] -= dz * diff;
            }
          }

          if (iy < N) {
            const down = idx + (N + 1);
            const d3 = down * 3;
            const dx = this.positions[d3] - this.positions[i3];
            const dy = this.positions[d3 + 1] - this.positions[i3 + 1];
            const dz = this.positions[d3 + 2] - this.positions[i3 + 2];
            const d = Math.hypot(dx, dy, dz) || 1e-6;
            const diff = ((d - restSpacing) / d) * 0.36 * relaxScale;
            if (!this.pinned[idx]) {
              this.positions[i3] += dx * diff;
              this.positions[i3 + 1] += dy * diff;
              this.positions[i3 + 2] += dz * diff;
            }
            if (!this.pinned[down]) {
              this.positions[d3] -= dx * diff;
              this.positions[d3 + 1] -= dy * diff;
              this.positions[d3 + 2] -= dz * diff;
            }
          }
        }
      }
    }

    // 3. Snap tiny residual motion & compute surface normals for fold shading
    const invDtScale = 1 / Math.max(0.25, dtScale);
    for (let iy = 0; iy <= N; iy++) {
      for (let ix = 0; ix <= N; ix++) {
        const idx = iy * (N + 1) + ix;
        const i3 = idx * 3;
        const i2 = idx * 2;
        const disp =
          Math.abs(this.positions[i3] - this.restPositions[i2]) +
          Math.abs(this.positions[i3 + 1] - this.restPositions[i2 + 1]) +
          Math.abs(this.positions[i3 + 2]) +
          (Math.abs(this.positions[i3] - this.oldPositions[i3]) +
            Math.abs(this.positions[i3 + 1] - this.oldPositions[i3 + 1])) *
            invDtScale;
        if (disp > maxEnergy) maxEnergy = disp;

        const left = ix > 0 ? idx - 1 : idx;
        const right = ix < N ? idx + 1 : idx;
        const up = iy > 0 ? idx - (N + 1) : idx;
        const down = iy < N ? idx + (N + 1) : idx;

        const dzdx = (this.positions[right * 3 + 2] - this.positions[left * 3 + 2]) * 18;
        const dzdy = (this.positions[up * 3 + 2] - this.positions[down * 3 + 2]) * 18;
        const len = Math.hypot(-dzdx, -dzdy, 1) || 1;
        this.normals[i3] = -dzdx / len;
        this.normals[i3 + 1] = -dzdy / len;
        this.normals[i3 + 2] = 1 / len;
      }
    }

    if (!this.grab.active && maxEnergy < 0.0008) {
      for (let idx = 0; idx < this.vertsCount; idx++) {
        const i3 = idx * 3;
        const i2 = idx * 2;
        this.positions[i3] = this.restPositions[i2];
        this.positions[i3 + 1] = this.restPositions[i2 + 1];
        this.positions[i3 + 2] = 0;
        this.oldPositions[i3] = this.restPositions[i2];
        this.oldPositions[i3 + 1] = this.restPositions[i2 + 1];
        this.oldPositions[i3 + 2] = 0;
        this.normals[i3] = 0;
        this.normals[i3 + 1] = 0;
        this.normals[i3 + 2] = 1;
      }
      return false;
    }

    return true;
  }

  render() {
    const gl = this.gl;
    if (!gl || !this.program || !this.sourceCanvas || this.contextLost || gl.isContextLost()) {
      return;
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (this.textureDirty && this.sourceCanvas.width > 0 && this.sourceCanvas.height > 0) {
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.sourceCanvas);
      this.textureDirty = false;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuffer);
    if (this.posBufferCapacity !== this.positions.byteLength) {
      gl.bufferData(gl.ARRAY_BUFFER, this.positions, gl.DYNAMIC_DRAW);
      this.posBufferCapacity = this.positions.byteLength;
    } else {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.positions);
    }
    gl.enableVertexAttribArray(this.posLoc);
    gl.vertexAttribPointer(this.posLoc, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.normBuffer);
    if (this.normBufferCapacity !== this.normals.byteLength) {
      gl.bufferData(gl.ARRAY_BUFFER, this.normals, gl.DYNAMIC_DRAW);
      this.normBufferCapacity = this.normals.byteLength;
    } else {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.normals);
    }
    gl.enableVertexAttribArray(this.normLoc);
    gl.vertexAttribPointer(this.normLoc, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuffer);
    gl.drawElements(gl.TRIANGLES, this.indices.length, gl.UNSIGNED_SHORT, 0);
  }

  ensureLoop() {
    if (this.rafId !== null || !this.isActive()) return;
    this.lastFrameTime = null;
    this.prevDt = 1 / 60;

    const tick = (now) => {
      if (!this.isActive()) {
        this.rafId = null;
        this.lastFrameTime = null;
        return;
      }
      const dt = this.lastFrameTime !== null ? (now - this.lastFrameTime) / 1000 : 1 / 60;
      this.lastFrameTime = now;
      const stillMoving = this.stepPhysics(dt);
      this.render();

      if (stillMoving || this.grab.active || this.textureDirty) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
        this.lastFrameTime = null;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }
}
