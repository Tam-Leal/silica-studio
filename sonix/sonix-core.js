/**
 * SONIX | Real-Time Voice, Audio & Acoustic Visualizers (<sonix-core>)
 * Pure Vanilla JS Web Component | Zero Dependencies | Web Audio API Ready
 *
 * 9 Interactive Audio & Voice Micro-Visualizers for Voice AI, Players & Call UIs:
 *   waveform | bars | radial | cadence | matrix | sonar | helix | particles | spectrogram
 */
(function (global) {
  'use strict';

  const THEMES = {
    pearl:   { hi: [255, 255, 255], mid: [203, 213, 225], dim: [71, 85, 105],   accent: [255, 255, 255], glow: 'rgba(255,255,255,0.16)' },
    indigo:  { hi: [245, 243, 255], mid: [139, 92, 246],  dim: [55, 48, 107],   accent: [167, 139, 250], glow: 'rgba(139,92,246,0.22)'  },
    emerald: { hi: [236, 253, 245], mid: [16, 185, 129],  dim: [6, 78, 59],     accent: [52, 211, 153],  glow: 'rgba(16,185,129,0.22)'  },
    amber:   { hi: [255, 251, 235], mid: [245, 158, 11],  dim: [92, 45, 10],    accent: [251, 191, 36],  glow: 'rgba(245,158,11,0.22)'  },
    cyan:    { hi: [236, 254, 255], mid: [6, 182, 212],   dim: [21, 94, 117],   accent: [34, 211, 238],  glow: 'rgba(6,182,212,0.22)'   },
    crimson: { hi: [255, 241, 242], mid: [244, 63, 94],   dim: [136, 19, 55],   accent: [251, 113, 133], glow: 'rgba(244,63,94,0.22)'   }
  };

  const STATE_ALIASES = {
    wave: 'waveform',
    siri: 'waveform',
    spectrum: 'bars',
    equalizer: 'bars',
    eq: 'bars',
    orb: 'radial',
    circular: 'radial',
    recorder: 'cadence',
    timeline: 'cadence',
    vu: 'matrix',
    led: 'matrix',
    ripple: 'sonar',
    stereo: 'helix',
    dna: 'helix',
    swarm: 'particles',
    cymatics: 'particles',
    waterfall: 'spectrogram'
  };

  // Shared live microphone / Web Audio Analyser bus so all <sonix-core> instances can react together
  const SharedAudioBus = {
    ctx: null,
    analyser: null,
    freqData: null,
    timeData: null,
    stream: null,
    active: false,

    async enableMic() {
      if (this.active && this.analyser) return true;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Web Audio or Microphone API not supported in this browser.');
      }
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      this.ctx = new AudioCtx();
      const source = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      source.connect(this.analyser);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.timeData = new Uint8Array(this.analyser.frequencyBinCount);
      this.active = true;
      return true;
    },

    disableMic() {
      if (this.stream) {
        this.stream.getTracks().forEach(t => t.stop());
        this.stream = null;
      }
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
      this.ctx = null;
      this.analyser = null;
      this.active = false;
    },

    sample() {
      if (!this.active || !this.analyser) return null;
      this.analyser.getByteFrequencyData(this.freqData);
      this.analyser.getByteTimeDomainData(this.timeData);
      return { freq: this.freqData, time: this.timeData };
    }
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'waveform';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class SonixInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.mode = options.mode || 'speaking'; // 'speaking' | 'listening' | 'beat'
      this.paused = Boolean(options.paused);
      this.speedMult = options.speed || 1.0;
      this.customAnalyser = null;

      this.rawTime = 0;
      this.lastTs = performance.now();
      this.mouse = { x: 0.5, y: 0.5, nx: 0, ny: 0, active: false };
      this.pulse = 0;

      this._initData();
      this._bindEvents();
      this._loop = this._loop.bind(this);
      this._raf = requestAnimationFrame(this._loop);
    }

    _initData() {
      // 32 frequency bins + peak-hold array
      this.numBands = 32;
      this.bands = new Float32Array(this.numBands);
      this.peaks = new Float32Array(this.numBands);
      this.energy = 0.35;

      // Cadence scrolling history (48 slices)
      this.historyLen = 48;
      this.history = Array.from({ length: this.historyLen }, (_, i) => {
        return 0.15 + 0.35 * Math.abs(Math.sin(i * 0.42)) * Math.sin(i * 0.17);
      });
      this.historyAccum = 0;

      // Spectrogram waterfall rows (7 ridges x 28 points)
      this.specRows = 7;
      this.specCols = 28;
      this.specGrid = Array.from({ length: this.specRows }, () => new Float32Array(this.specCols));
      this.specAccum = 0;

      // Sonar acoustic rings
      this.sonarRings = [
        { r: 0.12, strength: 0.85 },
        { r: 0.38, strength: 0.65 },
        { r: 0.64, strength: 0.45 },
        { r: 0.88, strength: 0.25 }
      ];

      // Harmonic particles (38 particles)
      this.particles = Array.from({ length: 38 }, (_, i) => {
        const angle = (i / 38) * Math.PI * 2 + (i % 3) * 0.4;
        const radius = 0.18 + ((i * 17) % 29) / 29 * 0.68;
        return {
          baseAngle: angle,
          baseR: radius,
          band: i % 16,
          size: 1.4 + (i % 3) * 0.55,
          phase: i * 0.73
        };
      });
    }

    _bindEvents() {
      this._onMove = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        this.mouse.x = Math.max(0, Math.min(1, x));
        this.mouse.y = Math.max(0, Math.min(1, y));
        this.mouse.nx = (this.mouse.x - 0.5) * 2;
        this.mouse.ny = (this.mouse.y - 0.5) * 2;
        this.mouse.active = true;
      };
      this._onLeave = () => {
        this.mouse.active = false;
      };
      this._onDown = () => {
        this.triggerPulse();
      };

      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);
      this.canvas.addEventListener('mousedown', this._onDown);
    }

    triggerPulse() {
      this.pulse = 1.0;
      for (let i = 0; i < this.numBands; i++) {
        const centerBoost = Math.exp(-Math.pow((i - this.numBands * 0.45) / 8, 2));
        this.bands[i] = Math.min(1, this.bands[i] + 0.45 * centerBoost + 0.2);
        this.peaks[i] = Math.max(this.peaks[i], this.bands[i]);
      }
      this.sonarRings.unshift({ r: 0.06, strength: 1.0 });
      if (this.sonarRings.length > 6) this.sonarRings.pop();
    }

    setTheme(theme) {
      if (THEMES[theme]) this.theme = theme;
    }

    setState(state) {
      this.state = normalizeState(state);
    }

    setMode(mode) {
      this.mode = mode || 'speaking';
    }

    connectAnalyser(analyserNode) {
      this.customAnalyser = analyserNode;
      if (analyserNode) {
        this._customFreq = new Uint8Array(analyserNode.frequencyBinCount);
      }
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
      this.canvas.removeEventListener('mousedown', this._onDown);
    }

    _updateAudioTelemetry(dt, t) {
      // 1. Check custom analyser or shared live microphone bus
      let liveSample = null;
      if (this.customAnalyser && this._customFreq) {
        this.customAnalyser.getByteFrequencyData(this._customFreq);
        liveSample = { freq: this._customFreq };
      } else if (SharedAudioBus.active) {
        liveSample = SharedAudioBus.sample();
      }

      let sum = 0;
      if (liveSample && liveSample.freq) {
        const f = liveSample.freq;
        for (let i = 0; i < this.numBands; i++) {
          const idx = Math.min(f.length - 1, Math.floor((i / this.numBands) * (f.length * 0.72)));
          let val = (f[idx] / 255) * 1.15;
          if (this.mouse.active) {
            const dist = Math.abs(i / (this.numBands - 1) - this.mouse.x);
            if (dist < 0.22) val += (0.22 - dist) * 1.3;
          }
          val = Math.min(1, val + this.pulse * 0.4);
          this.bands[i] = lerp(this.bands[i], val, Math.min(1, dt * 16));
          if (this.bands[i] > this.peaks[i]) {
            this.peaks[i] = this.bands[i];
          } else {
            this.peaks[i] = Math.max(0, this.peaks[i] - dt * 0.38);
          }
          sum += this.bands[i];
        }
      } else {
        // Procedural Acoustic Engine: realistic speech formants, listening floor, or beat spectrum
        const syllabicGate = 0.5 + 0.5 * Math.sin(t * 3.4) * Math.cos(t * 1.9 + 0.5);
        const phrasePause = Math.sin(t * 0.95) > -0.55 ? 1.0 : 0.18;
        const beatKick = Math.pow(Math.max(0, Math.sin(t * 5.2)), 4);
        const beatHat = Math.pow(Math.max(0, Math.sin(t * 10.4 + 1.1)), 6);

        for (let i = 0; i < this.numBands; i++) {
          const u = i / (this.numBands - 1);
          let target = 0.08;

          if (this.mode === 'listening') {
            const breath = 0.10 + 0.08 * Math.sin(t * 1.8 + u * 4.2);
            const microBlip = Math.max(0, Math.sin(t * 4.5 - i * 0.5)) * 0.07;
            target = breath + microBlip;
          } else if (this.mode === 'beat') {
            const bass = Math.exp(-Math.pow(u / 0.24, 2)) * beatKick * 0.92;
            const midSynth = Math.exp(-Math.pow((u - 0.5) / 0.22, 2)) * (0.35 + 0.4 * Math.sin(t * 3.8 + i * 0.35));
            const hiHat = Math.exp(-Math.pow((u - 0.85) / 0.18, 2)) * beatHat * 0.78;
            target = 0.08 + bass + midSynth + hiHat;
          } else {
            // 'speaking' (default): Dual vocal formants F1 & F2 shifting naturally
            const f1Center = 0.25 + 0.12 * Math.sin(t * 2.7);
            const f2Center = 0.62 + 0.16 * Math.cos(t * 3.3);
            const f1 = Math.exp(-Math.pow((u - f1Center) / 0.18, 2));
            const f2 = Math.exp(-Math.pow((u - f2Center) / 0.15, 2)) * 0.82;
            const harmonic = 0.5 + 0.5 * Math.sin(t * 7.5 - i * 0.55);
            const cadence = (0.28 + 0.72 * syllabicGate) * phrasePause;
            target = 0.06 + (f1 + f2) * (0.45 + 0.55 * harmonic) * cadence;
          }

          // Interactive cursor frequency boost
          if (this.mouse.active) {
            const dMouse = Math.abs(u - this.mouse.x);
            const boost = Math.exp(-Math.pow(dMouse / 0.16, 2)) * (1.15 - this.mouse.y * 0.55);
            target = Math.min(1, target + boost * 0.55);
          }

          target = Math.min(1, target + this.pulse * 0.5 * Math.exp(-Math.pow((u - 0.5) / 0.35, 2)));
          this.bands[i] = lerp(this.bands[i], target, Math.min(1, dt * 14));

          if (this.bands[i] > this.peaks[i]) {
            this.peaks[i] = this.bands[i];
          } else {
            this.peaks[i] = Math.max(0, this.peaks[i] - dt * 0.36);
          }
          sum += this.bands[i];
        }
      }

      this.energy = sum / this.numBands;

      // Update scrolling recorder timeline history
      this.historyAccum += dt;
      if (this.historyAccum >= 0.045) {
        this.historyAccum = 0;
        this.history.shift();
        const latest = Math.min(1, this.energy * 1.45 + (Math.sin(t * 11) * 0.08));
        this.history.push(Math.max(0.06, latest));
      }

      // Update waterfall spectrogram rows
      this.specAccum += dt;
      if (this.specAccum >= 0.055) {
        this.specAccum = 0;
        for (let r = this.specRows - 1; r > 0; r--) {
          this.specGrid[r].set(this.specGrid[r - 1]);
        }
        for (let c = 0; c < this.specCols; c++) {
          const bIdx = Math.min(this.numBands - 1, Math.floor((c / (this.specCols - 1)) * (this.numBands - 1)));
          this.specGrid[0][c] = this.bands[bIdx];
        }
      }
    }

    _loop(now) {
      this._raf = requestAnimationFrame(this._loop);
      if (this.canvas.offsetParent === null) {
        this.lastTs = now;
        return;
      }
      const dt = Math.min((now - this.lastTs) / 1000, 0.1);
      this.lastTs = now;

      if (!this.paused) {
        this.rawTime += dt * this.speedMult;
        this.pulse = Math.max(0, this.pulse - dt * 2.2);
        this._updateAudioTelemetry(dt, this.rawTime);
      }

      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width || this.canvas.clientWidth || 240;
      const h = rect.height || this.canvas.clientHeight || 120;

      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const pal = THEMES[this.theme] || THEMES.pearl;
      const t = this.rawTime;

      // Auto-LOD: Compact inline voice status pill when size <= 36px
      if (Math.min(w, h) <= 36) {
        this._renderMini(ctx, w, h, t, pal);
        ctx.restore();
        return;
      }

      switch (this.state) {
        case 'waveform':    this._renderWaveform(ctx, w, h, t, pal); break;
        case 'bars':        this._renderBars(ctx, w, h, t, pal); break;
        case 'radial':      this._renderRadial(ctx, w, h, t, pal); break;
        case 'cadence':     this._renderCadence(ctx, w, h, t, pal); break;
        case 'matrix':      this._renderMatrix(ctx, w, h, t, pal); break;
        case 'sonar':       this._renderSonar(ctx, w, h, t, pal); break;
        case 'helix':       this._renderHelix(ctx, w, h, t, pal); break;
        case 'particles':   this._renderParticles(ctx, w, h, t, pal); break;
        case 'spectrogram': this._renderSpectrogram(ctx, w, h, t, pal); break;
        default:            this._renderWaveform(ctx, w, h, t, pal); break;
      }

      ctx.restore();
    }

    // Compact 18x18-36x36 Voice Activity Pill Renderer
    _renderMini(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const r = Math.min(w, h) * 0.42;

      if (this.state === 'radial' || this.state === 'sonar') {
        const dynR = r * (0.55 + this.energy * 0.45);
        ctx.strokeStyle = rgba(pal.mid, 0.55);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = rgba(pal.hi, 0.95);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, dynR * 0.65), 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (this.state === 'waveform' || this.state === 'helix') {
        ctx.strokeStyle = rgba(pal.hi, 0.95);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 14; i++) {
          const u = i / 14;
          const x = w * 0.12 + u * (w * 0.76);
          const env = Math.sin(u * Math.PI);
          const amp = (0.25 + this.energy * 0.75) * r * 0.85;
          const y = cy + Math.sin(u * Math.PI * 3 - t * 6) * amp * env;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        return;
      }

      // Default Mini Equalizer Bars (5 crisp bars)
      const count = 5;
      const barW = Math.max(1.6, w * 0.1);
      const gap = (w * 0.72 - count * barW) / (count - 1);
      const startX = w * 0.14;

      for (let i = 0; i < count; i++) {
        const bVal = this.bands[Math.min(this.numBands - 1, i * 6 + 2)];
        const bh = Math.max(2.5, (0.2 + bVal * 0.8) * (h * 0.72));
        const x = startX + i * (barW + gap);
        const y = cy - bh / 2;
        ctx.fillStyle = i === 2 ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.8);
        ctx.beginPath();
        ctx.roundRect(x, y, barW, bh, 1);
        ctx.fill();
      }
    }

    // 1. WAVEFORM: Liquid Multi-Harmonic Voice Ribbons (Siri / OpenAI Voice style)
    _renderWaveform(ctx, w, h, t, pal) {
      const padX = w * 0.06;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const maxAmp = h * 0.38;

      // Baseline reference
      ctx.strokeStyle = rgba(pal.mid, 0.14);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, cy);
      ctx.lineTo(w - padX, cy);
      ctx.stroke();

      const layers = [
        { freq: 2.6, speed: 5.2, scale: 1.00, alpha: 0.95, fillAlpha: 0.14, width: 2.0, hi: true,  phase: 0 },
        { freq: 3.4, speed: -4.1, scale: 0.72, alpha: 0.65, fillAlpha: 0.08, width: 1.4, hi: false, phase: 1.4 },
        { freq: 1.8, speed: 3.3, scale: 0.50, alpha: 0.42, fillAlpha: 0.05, width: 1.1, hi: false, phase: 2.8 }
      ];

      const steps = 56;
      layers.forEach((layer) => {
        // Draw mirrored upper/lower filled acoustic envelope
        ctx.fillStyle = layer.hi ? rgba(pal.hi, layer.fillAlpha) : rgba(pal.mid, layer.fillAlpha);
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = padX + u * usableW;
          const bIdx = Math.min(this.numBands - 1, Math.floor(u * (this.numBands - 1)));
          const localE = 0.22 + this.bands[bIdx] * 0.88;
          const env = Math.pow(Math.sin(u * Math.PI), 1.35);
          const wave = Math.sin(u * Math.PI * 2 * layer.freq + t * layer.speed + layer.phase);
          const y = cy + wave * maxAmp * layer.scale * env * localE;
          if (s === 0) ctx.moveTo(x, cy);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w - padX, cy);
        ctx.closePath();
        ctx.fill();

        // Crisp stroke line
        ctx.strokeStyle = layer.hi ? rgba(pal.hi, layer.alpha) : rgba(pal.mid, layer.alpha);
        ctx.lineWidth = layer.width;
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = padX + u * usableW;
          const bIdx = Math.min(this.numBands - 1, Math.floor(u * (this.numBands - 1)));
          const localE = 0.22 + this.bands[bIdx] * 0.88;
          const env = Math.pow(Math.sin(u * Math.PI), 1.35);
          const wave = Math.sin(u * Math.PI * 2 * layer.freq + t * layer.speed + layer.phase);
          const y = cy + wave * maxAmp * layer.scale * env * localE;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    // 2. BARS: Studio 28-Band Frequency Equalizer with Peak-Hold & Reflection
    _renderBars(ctx, w, h, t, pal) {
      const count = 24;
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const baseLine = h * 0.78;
      const maxBarH = h * 0.58;
      const gap = 3.5;
      const barW = Math.max(2, (usableW - (count - 1) * gap) / count);

      for (let i = 0; i < count; i++) {
        const bIdx = Math.floor((i / (count - 1)) * (this.numBands - 1));
        const val = this.bands[bIdx];
        const peak = this.peaks[bIdx];

        const bh = Math.max(3, val * maxBarH);
        const x = padX + i * (barW + gap);
        const y = baseLine - bh;

        const isHot = val > 0.68;
        ctx.fillStyle = isHot ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.45 + val * 0.5);
        ctx.beginPath();
        ctx.roundRect(x, y, barW, bh, 1.5);
        ctx.fill();

        // Peak hold floating cap
        const peakY = baseLine - Math.max(4, peak * maxBarH) - 3;
        ctx.fillStyle = rgba(pal.hi, 0.88);
        ctx.fillRect(x, peakY, barW, 1.6);

        // Subtle studio floor reflection
        const refH = bh * 0.22;
        ctx.fillStyle = rgba(pal.mid, 0.14 * val);
        ctx.beginPath();
        ctx.roundRect(x, baseLine + 3, barW, refH, 1);
        ctx.fill();
      }
    }

    // 3. RADIAL: 360-Degree Polar Acoustic Voice Halo
    _renderRadial(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const baseR = Math.min(w, h) * 0.23;
      const maxSpoke = Math.min(w, h) * 0.22;
      const count = 36;

      // Subtle inner core breathing with vocal energy
      const coreR = baseR * (0.62 + this.energy * 0.35 + this.pulse * 0.15);
      ctx.fillStyle = rgba(pal.mid, 0.12 + this.energy * 0.15);
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgba(pal.hi, 0.75);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 0.75, 0, Math.PI * 2);
      ctx.stroke();

      // Radial frequency bars around the perimeter
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + t * 0.25;
        const mirrorIdx = i < count / 2 ? i : count - 1 - i;
        const bIdx = Math.min(this.numBands - 1, Math.floor((mirrorIdx / (count / 2)) * (this.numBands - 1)));
        const val = this.bands[bIdx];
        const len = 3 + val * maxSpoke;

        const x1 = cx + Math.cos(angle) * baseR;
        const y1 = cy + Math.sin(angle) * baseR;
        const x2 = cx + Math.cos(angle) * (baseR + len);
        const y2 = cy + Math.sin(angle) * (baseR + len);

        ctx.strokeStyle = val > 0.65 ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.4 + val * 0.55);
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }

    // 4. CADENCE: Live Voice Recorder Timeline with Playhead & Scrubbing
    _renderCadence(ctx, w, h, t, pal) {
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const maxH = h * 0.68;

      const playheadRatio = this.mouse.active ? this.mouse.x : 0.78;
      const playheadX = padX + playheadRatio * usableW;

      const count = this.history.length;
      const gap = 2.5;
      const barW = Math.max(1.8, (usableW - (count - 1) * gap) / count);

      for (let i = 0; i < count; i++) {
        const x = padX + i * (barW + gap);
        const isPast = x <= playheadX;
        const val = this.history[i];
        const bh = Math.max(3, val * maxH);

        ctx.fillStyle = isPast
          ? (val > 0.62 ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.82))
          : rgba(pal.mid, 0.22);

        ctx.beginPath();
        ctx.roundRect(x, cy - bh / 2, barW, bh, 1.2);
        ctx.fill();
      }

      // Live recording playhead line & beacon
      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(playheadX, h * 0.12);
      ctx.lineTo(playheadX, h * 0.88);
      ctx.stroke();

      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(playheadX, h * 0.12, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. MATRIX: Quantized Studio LED Decibel Grid
    _renderMatrix(ctx, w, h, t, pal) {
      const cols = 16;
      const rows = 7;
      const padX = w * 0.09, padY = h * 0.15;
      const usableW = w - padX * 2, usableH = h - padY * 2;
      const gapX = 4, gapY = 3.5;
      const cellW = (usableW - (cols - 1) * gapX) / cols;
      const cellH = (usableH - (rows - 1) * gapY) / rows;

      for (let c = 0; c < cols; c++) {
        const bIdx = Math.floor((c / (cols - 1)) * (this.numBands - 1));
        const val = this.bands[bIdx];
        const activeRows = Math.round(val * rows);

        for (let r = 0; r < rows; r++) {
          // r=0 is bottom row, r=rows-1 is top peak row
          const x = padX + c * (cellW + gapX);
          const y = padY + (rows - 1 - r) * (cellH + gapY);
          const lit = r < activeRows;
          const isPeakRow = r >= rows - 2;

          if (lit) {
            ctx.fillStyle = isPeakRow ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.65 + (r / rows) * 0.3);
          } else {
            ctx.fillStyle = rgba(pal.mid, 0.11);
          }
          ctx.beginPath();
          ctx.roundRect(x, y, cellW, cellH, 1.5);
          ctx.fill();
        }
      }
    }

    // 6. SONAR: Concentric Spatial Voice Ripples & Directional Interference
    _renderSonar(ctx, w, h, t, pal) {
      const cx = this.mouse.active ? lerp(w / 2, this.mouse.x * w, 0.35) : w / 2;
      const cy = this.mouse.active ? lerp(h / 2, this.mouse.y * h, 0.35) : h / 2;
      const maxR = Math.min(w, h) * 0.44;

      // Advance rings based on vocal energy
      this.sonarRings.forEach((ring) => {
        if (!this.paused) {
          ring.r += (0.004 + this.energy * 0.008) * this.speedMult;
          if (ring.r > 1.0) ring.r -= 1.0;
        }
        const radius = Math.max(4, ring.r * maxR);
        const alpha = (1 - ring.r) * (0.45 + this.energy * 0.55);

        ctx.strokeStyle = ring.r < 0.35 ? rgba(pal.hi, alpha) : rgba(pal.mid, alpha);
        ctx.lineWidth = 1.6 * (1 - ring.r * 0.5) + 0.6;
        ctx.beginPath();

        // Modulate ring contour slightly with frequency bands
        const segs = 40;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const bIdx = s % this.numBands;
          const wobble = 1 + (this.bands[bIdx] - 0.3) * 0.14 * ring.r;
          const px = cx + Math.cos(a) * radius * wobble;
          const py = cy + Math.sin(a) * radius * wobble;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      });

      // Vocal emitter core
      const coreR = 4.5 + this.energy * 5.5;
      ctx.fillStyle = rgba(pal.hi, 0.95);
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. HELIX: Stereo Left/Right Phase DNA Braid
    _renderHelix(ctx, w, h, t, pal) {
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const maxAmp = h * 0.34;
      const nodes = 22;

      for (let i = 0; i < nodes; i++) {
        const u = i / (nodes - 1);
        const x = padX + u * usableW;
        const bIdx = Math.floor(u * (this.numBands - 1));
        const amp = (0.25 + this.bands[bIdx] * 0.75) * maxAmp * Math.sin(u * Math.PI);
        const phase = u * Math.PI * 3.2 - t * 4.0;

        const y1 = cy + Math.sin(phase) * amp;
        const y2 = cy - Math.sin(phase) * amp;
        const z = Math.cos(phase); // depth indicator

        // Connecting stereo phase rung
        ctx.strokeStyle = rgba(pal.mid, 0.25 + Math.abs(z) * 0.25);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();

        // Left channel node
        ctx.fillStyle = z >= 0 ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.45);
        ctx.beginPath();
        ctx.arc(x, y1, z >= 0 ? 2.7 : 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Right channel node
        ctx.fillStyle = z < 0 ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.45);
        ctx.beginPath();
        ctx.arc(x, y2, z < 0 ? 2.7 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. PARTICLES: Cymatic Harmonic Vocal Swarm
    _renderParticles(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const scale = Math.min(w, h) * 0.46;

      this.particles.forEach((p, idx) => {
        const bandVal = this.bands[p.band];
        const angle = p.baseAngle + t * (0.35 + (idx % 3) * 0.15) * (idx % 2 === 0 ? 1 : -1);
        const breath = p.baseR * (0.65 + bandVal * 0.55) + Math.sin(t * 3 + p.phase) * 0.05;

        let px = cx + Math.cos(angle) * breath * scale * 1.25;
        let py = cy + Math.sin(angle) * breath * scale * 0.85;

        if (this.mouse.active) {
          const mx = this.mouse.x * w, my = this.mouse.y * h;
          const dx = px - mx, dy = py - my;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 48) {
            const push = (48 - d) / 48;
            px += (dx / d) * push * 14;
            py += (dy / d) * push * 14;
          }
        }

        const hot = bandVal > 0.62;
        if (hot) {
          ctx.strokeStyle = rgba(pal.mid, 0.2);
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(px, py);
          ctx.stroke();
        }

        ctx.fillStyle = hot ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.45 + bandVal * 0.45);
        ctx.beginPath();
        ctx.arc(px, py, p.size + bandVal * 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 9. SPECTROGRAM: 3D Isometric Frequency Waterfall Ridges
    _renderSpectrogram(ctx, w, h, t, pal) {
      const padX = w * 0.12;
      const usableW = w - padX * 2;
      const topY = h * 0.26;
      const rowStepY = (h * 0.62) / (this.specRows - 1);
      const maxPeakH = h * 0.34;

      // Draw from back row to front row (painter's algorithm)
      for (let r = this.specRows - 1; r >= 0; r--) {
        const row = this.specGrid[r];
        const depthFrac = 1 - r / (this.specRows - 1); // 1 = front, 0 = back
        const baseY = topY + (this.specRows - 1 - r) * rowStepY;
        const indent = (r - (this.specRows - 1) / 2) * 3.5;

        ctx.fillStyle = 'rgba(6, 7, 11, 0.85)';
        ctx.strokeStyle = r === 0
          ? rgba(pal.hi, 0.96)
          : rgba(pal.mid, 0.22 + depthFrac * 0.55);
        ctx.lineWidth = r === 0 ? 1.8 : 1.1;

        ctx.beginPath();
        for (let c = 0; c < this.specCols; c++) {
          const u = c / (this.specCols - 1);
          const env = Math.sin(u * Math.PI);
          const x = padX + indent + u * usableW;
          const y = baseY - row[c] * maxPeakH * env * (0.45 + depthFrac * 0.55);
          if (c === 0) ctx.moveTo(x, baseY);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(padX + indent + usableW, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function getSnippet({ state = 'waveform', theme = 'pearl', mode = 'speaking', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);
    const pal = THEMES[theme] || THEMES.pearl;

    if (format === 'webcomponent') {
      return `<!-- 1. Include Sonix once -->
<script src="./sonix-core.js"><\/script>

<!-- 2. Drop inside any Voice AI player, recorder, or Bento card -->
<sonix-core state="${cleanState}" theme="${theme}" mode="${mode}" width="${width}" height="${height}"></sonix-core>

<!-- Compact inline voice/call indicator pill (18px) -->
<sonix-core state="${cleanState}" theme="${theme}" mode="${mode}" width="18" height="18"></sonix-core>`;
    }

    if (format === 'react') {
      return `import './sonix-core.js';

export function VoiceVisualizerCard() {
  return (
    <div className="rounded-2xl bg-[#090b11] border border-white/10 p-4 flex items-center justify-between">
      <sonix-core
        state="${cleanState}"
        theme="${theme}"
        mode="${mode}"
        width="${width}"
        height="${height}"
      />
    </div>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Sonix "${cleanState}" real-time voice & audio visualizer (theme: "${theme}", mode: "${mode}") to this project:
1. Copy \`sonix-core.js\` into the project and import it on the client.
2. Render \`<sonix-core state="${cleanState}" theme="${theme}" mode="${mode}" width="${width}" height="${height}"></sonix-core>\` inside the voice player, recording modal, or feature card.
3. For inline active-speaker pills, use \`<sonix-core state="${cleanState}" theme="${theme}" width="18" height="18"></sonix-core>\`.
4. Optional: call \`window.Sonix.enableMic()\` to bind all visualizers to the live microphone via Web Audio API.`;
    }

    // Standalone zero-dependency HTML5 Canvas snippet
    return `<canvas id="sonix-${cleanState}" style="width:${width}px;height:${height}px;display:block;"></canvas>
<script>
(function(){
  const c = document.getElementById('sonix-${cleanState}'), ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio||1, 2), W = ${width}, H = ${height};
  c.width = W*dpr; c.height = H*dpr;
  const hi = [${pal.hi}], mid = [${pal.mid}];
  const rgba = (rgb,a) => \`rgba(\${rgb[0]},\${rgb[1]},\${rgb[2]},\${Math.max(0,Math.min(1,a)).toFixed(3)})\`;
  let t0 = performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    const t = (now - t0)/1000, cy = H/2;
    ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
    const bars = 24, pad = W*0.08, gap = 3, bw = (W - pad*2 - (bars-1)*gap)/bars;
    const gate = 0.35 + 0.65 * Math.abs(Math.sin(t*3.2)*Math.cos(t*1.8));
    for(let i=0; i<bars; i++){
      const u = i/(bars-1), env = Math.sin(u*Math.PI);
      const val = Math.min(1, (0.15 + 0.85*Math.abs(Math.sin(t*6 - i*0.45))*env*gate));
      const bh = Math.max(3, val*H*0.64), x = pad + i*(bw+gap);
      ctx.fillStyle = val > 0.65 ? rgba(hi, 0.95) : rgba(mid, 0.4 + val*0.5);
      ctx.beginPath(); ctx.roundRect(x, cy - bh/2, bw, bh, 1.5); ctx.fill();
    }
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();
<\/script>`;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('sonix-core')) {
    class SonixCoreElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'mode', 'width', 'height', 'size', 'paused', 'speed'];
      }
      connectedCallback() {
        if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
        const size = this.getAttribute('size');
        const w = this.getAttribute('width') || size || '240';
        const h = this.getAttribute('height') || size || '120';
        const cssW = /^\d+$/.test(w) ? `${w}px` : w;
        const cssH = /^\d+$/.test(h) ? `${h}px` : h;

        this.shadowRoot.innerHTML = `
          <style>
            :host { display: inline-block; width: ${cssW}; height: ${cssH}; position: relative; vertical-align: middle; }
            canvas { width: 100%; height: 100%; display: block; cursor: crosshair; }
          </style>
          <canvas></canvas>
        `;
        const canvas = this.shadowRoot.querySelector('canvas');
        this.instance = new SonixInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'waveform',
          mode: this.getAttribute('mode') || 'speaking',
          paused: this.getAttribute('paused') === 'true',
          speed: parseFloat(this.getAttribute('speed') || '1.0')
        });
      }
      attributeChangedCallback(name, oldVal, newVal) {
        if (!this.instance || oldVal === newVal) return;
        if (name === 'theme') this.instance.setTheme(newVal);
        if (name === 'state') this.instance.setState(newVal);
        if (name === 'mode') this.instance.setMode(newVal);
        if (name === 'speed') this.instance.speedMult = parseFloat(newVal);
        if (name === 'paused') {
          this.instance.paused = newVal === 'true';
          this.instance.lastTs = performance.now();
        }
        if (name === 'size') {
          const v = /^\d+$/.test(newVal) ? `${newVal}px` : newVal;
          this.style.width = v;
          this.style.height = v;
        }
        if (name === 'width') {
          this.style.width = /^\d+$/.test(newVal) ? `${newVal}px` : newVal;
        }
        if (name === 'height') {
          this.style.height = /^\d+$/.test(newVal) ? `${newVal}px` : newVal;
        }
      }
      setState(s) { this.setAttribute('state', s); }
      setTheme(t) { this.setAttribute('theme', t); }
      setMode(m) { this.setAttribute('mode', m); }
      pause() { this.setAttribute('paused', 'true'); }
      play() { this.setAttribute('paused', 'false'); }
      triggerPulse() { this.instance?.triggerPulse(); }
      connectAnalyser(analyser) { this.instance?.connectAnalyser(analyser); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define('sonix-core', SonixCoreElement);
  }

  global.Sonix = {
    Instance: SonixInstance,
    THEMES,
    getSnippet,
    enableMic: () => SharedAudioBus.enableMic(),
    disableMic: () => SharedAudioBus.disableMic(),
    isMicActive: () => SharedAudioBus.active,
    mount: (selectorOrEl, opts) => {
      const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      return new SonixInstance(el, opts);
    }
  };
})(window);
