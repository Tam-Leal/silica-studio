/**
 * TACTILE | Zero-MP3 Synthesized UI Sound Engine & Haptic Micro-Visualizers (<tactile-core>)
 * Pure Vanilla JS Web Component + Web Audio API Synthesizer | Zero Dependencies
 *
 * 9 Interactive UI Sound & Haptic Presets for Buttons, Switches, Command Palettes & AI Alerts:
 *   click | toggle | chime | ai | typing | whoosh | pulse | error | dial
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
    tap: 'click',
    button: 'click',
    switch: 'toggle',
    success: 'chime',
    agent: 'ai',
    complete: 'ai',
    key: 'typing',
    type: 'typing',
    swipe: 'whoosh',
    drawer: 'whoosh',
    ping: 'pulse',
    notification: 'pulse',
    warn: 'error',
    thud: 'error',
    wheel: 'dial',
    rotary: 'dial'
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'click';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // ============================================================================
  // 100% Procedural Web Audio API UI Sound Synthesizer (Zero MP3 files)
  // ============================================================================
  const SynthEngine = {
    ctx: null,
    muted: false,
    profile: 'crisp', // 'crisp' | 'soft' | 'cyber'
    volume: 0.35,
    _toggleParity: false,
    _listeners: new Set(),

    _ensureCtx() {
      if (this.muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    _profileParams() {
      if (this.profile === 'soft') {
        return { pitchMult: 0.82, filterFreq: 1800, decayMult: 1.15, wave: 'sine' };
      }
      if (this.profile === 'cyber') {
        return { pitchMult: 1.24, filterFreq: 6500, decayMult: 0.95, wave: 'triangle' };
      }
      return { pitchMult: 1.0, filterFreq: 4200, decayMult: 1.0, wave: 'sine' };
    },

    onTrigger(fn) {
      this._listeners.add(fn);
      return () => this._listeners.delete(fn);
    },

    _notify(soundName) {
      this._listeners.forEach(fn => {
        try { fn(soundName); } catch (_) {}
      });
    },

    play(name = 'click', opts = {}) {
      const clean = normalizeState(name);
      this._notify(clean);
      const ctx = this._ensureCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      const p = this._profileParams();
      const vol = (opts.volume ?? this.volume) * 0.65;

      // Master filter + gain per voice
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(p.filterFreq, now);
      master.gain.setValueAtTime(vol, now);
      filter.connect(master);
      master.connect(ctx.destination);

      switch (clean) {
        case 'click': {
          // Crisp micro-switch snap: rapid pitch drop + short tactile body
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = p.wave;
          osc.frequency.setValueAtTime(1450 * p.pitchMult, now);
          osc.frequency.exponentialRampToValueAtTime(210 * p.pitchMult, now + 0.032 * p.decayMult);
          g.gain.setValueAtTime(0.85, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.036 * p.decayMult);
          osc.connect(g);
          g.connect(filter);
          osc.start(now);
          osc.stop(now + 0.04 * p.decayMult);
          break;
        }

        case 'toggle': {
          // Bi-stable magnetic latch: two quick harmonic steps (up on enable, down on disable)
          this._toggleParity = !this._toggleParity;
          const f1 = (this._toggleParity ? 520 : 760) * p.pitchMult;
          const f2 = (this._toggleParity ? 780 : 500) * p.pitchMult;

          [f1, f2].forEach((freq, idx) => {
            const t0 = now + idx * 0.038;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t0);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t0 + 0.045 * p.decayMult);
            g.gain.setValueAtTime(0.65, t0);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05 * p.decayMult);
            osc.connect(g);
            g.connect(filter);
            osc.start(t0);
            osc.stop(t0 + 0.055 * p.decayMult);
          });
          break;
        }

        case 'chime': {
          // Harmonic success chord: C5 -> G5 -> E6 glassy bell triad
          const notes = [523.25, 783.99, 1318.51];
          notes.forEach((freq, i) => {
            const t0 = now + i * 0.055;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = p.wave;
            osc.frequency.setValueAtTime(freq * p.pitchMult, t0);
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(0.55 / (1 + i * 0.25), t0 + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34 * p.decayMult);
            osc.connect(g);
            g.connect(filter);
            osc.start(t0);
            osc.stop(t0 + 0.36 * p.decayMult);
          });
          break;
        }

        case 'ai': {
          // Ethereal AI Agent completion arpeggio: 4-note Lydian shimmer
          const notes = [440, 554.37, 659.25, 880, 1108.73];
          notes.forEach((freq, i) => {
            const t0 = now + i * 0.042;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = i % 2 === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq * p.pitchMult, t0);
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(0.42, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32 * p.decayMult);
            osc.connect(g);
            g.connect(filter);
            osc.start(t0);
            osc.stop(t0 + 0.34 * p.decayMult);
          });
          break;
        }

        case 'typing': {
          // Tactile keycap thock with slight natural organic pitch jitter
          const jitter = 0.94 + Math.random() * 0.12;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(760 * p.pitchMult * jitter, now);
          osc.frequency.exponentialRampToValueAtTime(145 * p.pitchMult, now + 0.024 * p.decayMult);
          g.gain.setValueAtTime(0.75, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.028 * p.decayMult);
          osc.connect(g);
          g.connect(filter);
          osc.start(now);
          osc.stop(now + 0.03 * p.decayMult);
          break;
        }

        case 'whoosh': {
          // Filtered white-noise airflow drawer sweep
          const dur = 0.22 * p.decayMult;
          const bufferSize = Math.floor(ctx.sampleRate * dur);
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
          }
          const noise = ctx.createBufferSource();
          noise.buffer = buffer;

          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.setValueAtTime(2.4, now);
          bp.frequency.setValueAtTime(260 * p.pitchMult, now);
          bp.frequency.exponentialRampToValueAtTime(1950 * p.pitchMult, now + dur * 0.65);
          bp.frequency.exponentialRampToValueAtTime(420 * p.pitchMult, now + dur);

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.9, now);
          g.gain.exponentialRampToValueAtTime(0.01, now + dur);

          noise.connect(bp);
          bp.connect(g);
          g.connect(filter);
          noise.start(now);
          noise.stop(now + dur);
          break;
        }

        case 'pulse': {
          // Sonar notification ping with subtle delayed harmonic echo tap
          [0, 0.095].forEach((delay, idx) => {
            const t0 = now + delay;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            const f = (idx === 0 ? 987.77 : 1318.51) * p.pitchMult;
            osc.frequency.setValueAtTime(f, t0);
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(idx === 0 ? 0.65 : 0.35, t0 + 0.006);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26 * p.decayMult);
            osc.connect(g);
            g.connect(filter);
            osc.start(t0);
            osc.stop(t0 + 0.28 * p.decayMult);
          });
          break;
        }

        case 'error': {
          // Damped low-end friction double-thud
          [0, 0.075].forEach((delay, idx) => {
            const t0 = now + delay;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            const fStart = (idx === 0 ? 185 : 145) * p.pitchMult;
            osc.frequency.setValueAtTime(fStart, t0);
            osc.frequency.exponentialRampToValueAtTime(fStart * 0.58, t0 + 0.08 * p.decayMult);

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(520, t0);

            g.gain.setValueAtTime(0.65, t0);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085 * p.decayMult);

            osc.connect(lp);
            lp.connect(g);
            g.connect(filter);
            osc.start(t0);
            osc.stop(t0 + 0.09 * p.decayMult);
          });
          break;
        }

        case 'dial': {
          // Ultra-crisp precision rotary encoder detent tick
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(2100 * p.pitchMult, now);
          osc.frequency.exponentialRampToValueAtTime(480 * p.pitchMult, now + 0.014);
          g.gain.setValueAtTime(0.55, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
          osc.connect(g);
          g.connect(filter);
          osc.start(now);
          osc.stop(now + 0.018);
          break;
        }
      }
    }
  };

  // Automatic declarative delegation: any element with [data-tactile="..."] plays on click!
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
      const target = e.target && e.target.closest ? e.target.closest('[data-tactile]') : null;
      if (target) {
        const preset = target.getAttribute('data-tactile') || 'click';
        SynthEngine.play(preset);
      }
    }, { passive: true });
  }

  // ============================================================================
  // Visual Haptic & Transient Canvas Renderer (<tactile-core>)
  // ============================================================================
  class TactileInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.paused = Boolean(options.paused);
      this.speedMult = options.speed || 1.0;
      this.soundOnInteract = options.sound !== false;

      this.rawTime = 0;
      this.lastTs = performance.now();
      this.mouse = { x: 0.5, y: 0.5, nx: 0, ny: 0, active: false };
      this.energy = 0;       // Excited transient energy (1.0 on trigger -> decays smoothly)
      this.togglePos = 1;    // For 'toggle' state latch position (0 or 1)
      this.toggleAnim = 1;
      this.lastDialSector = -1;
      this.lastKeyCol = -1;

      this._initData();
      this._bindEvents();
      this._unsub = SynthEngine.onTrigger((s) => {
        if (s === this.state) {
          this.energy = 1.0;
          if (this.state === 'toggle') this.togglePos = this.togglePos ? 0 : 1;
        }
      });

      this._loop = this._loop.bind(this);
      this._raf = requestAnimationFrame(this._loop);
    }

    _initData() {
      this.ripples = [
        { r: 0.15, a: 0.85 },
        { r: 0.45, a: 0.55 },
        { r: 0.75, a: 0.25 }
      ];
      this.autoDemoTimer = Math.random() * 2.5;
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

        // Rotary dial ticks as cursor rotates around the center!
        if (this.state === 'dial') {
          const angle = Math.atan2(this.mouse.ny, this.mouse.nx);
          const sector = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 16);
          if (sector !== this.lastDialSector) {
            this.lastDialSector = sector;
            this.energy = Math.max(this.energy, 0.75);
            if (this.soundOnInteract) SynthEngine.play('dial', { volume: 0.22 });
          }
        }

        // Typing key matrix ticks softly as cursor glides across keys
        if (this.state === 'typing') {
          const col = Math.floor(this.mouse.x * 7);
          if (col !== this.lastKeyCol) {
            this.lastKeyCol = col;
            this.energy = Math.max(this.energy, 0.7);
          }
        }
      };

      this._onLeave = () => {
        this.mouse.active = false;
        this.lastDialSector = -1;
        this.lastKeyCol = -1;
      };

      this._onDown = (e) => {
        e.stopPropagation();
        this.trigger(true);
      };

      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);
      this.canvas.addEventListener('mousedown', this._onDown);
    }

    trigger(playSound = true) {
      this.energy = 1.0;
      if (this.state === 'toggle') {
        this.togglePos = this.togglePos ? 0 : 1;
      }
      if (playSound && this.soundOnInteract) {
        SynthEngine.play(this.state);
      }
    }

    setTheme(theme) {
      if (THEMES[theme]) this.theme = theme;
    }

    setState(state) {
      this.state = normalizeState(state);
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
      if (this._unsub) this._unsub();
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
      this.canvas.removeEventListener('mousedown', this._onDown);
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
        this.energy = Math.max(0, this.energy - dt * 2.4);
        this.toggleAnim = lerp(this.toggleAnim, this.togglePos, Math.min(1, dt * 14));

        // Gentle autonomous visual pulse every ~2.6s so cards stay alive visually without noise
        this.autoDemoTimer += dt;
        if (this.autoDemoTimer > 2.6) {
          this.autoDemoTimer = 0;
          if (this.energy < 0.15) {
            this.energy = 0.55;
          }
        }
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

      if (Math.min(w, h) <= 36) {
        this._renderMini(ctx, w, h, t, pal);
        ctx.restore();
        return;
      }

      switch (this.state) {
        case 'click':  this._renderClick(ctx, w, h, t, pal); break;
        case 'toggle': this._renderToggle(ctx, w, h, t, pal); break;
        case 'chime':  this._renderChime(ctx, w, h, t, pal); break;
        case 'ai':     this._renderAI(ctx, w, h, t, pal); break;
        case 'typing': this._renderTyping(ctx, w, h, t, pal); break;
        case 'whoosh': this._renderWhoosh(ctx, w, h, t, pal); break;
        case 'pulse':  this._renderPulse(ctx, w, h, t, pal); break;
        case 'error':  this._renderError(ctx, w, h, t, pal); break;
        case 'dial':   this._renderDial(ctx, w, h, t, pal); break;
        default:       this._renderClick(ctx, w, h, t, pal); break;
      }

      ctx.restore();
    }

    // Compact 18x18 Tactile Indicator
    _renderMini(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const r = Math.min(w, h) * 0.38;
      const e = this.energy;

      ctx.strokeStyle = rgba(pal.mid, 0.55 + e * 0.4);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.75 + e * 0.25), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = rgba(pal.hi, 0.95);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, r * (0.38 + e * 0.25)), 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. CLICK: Mechanical Switch Transient Impulse + Spring Plunger
    _renderClick(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const e = this.energy;
      const pressY = e * 7;

      // Transient impulse wave across horizontal axis
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      ctx.strokeStyle = rgba(pal.mid, 0.35 + e * 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 54; i++) {
        const u = i / 54;
        const x = padX + u * usableW;
        const dCenter = (u - 0.5) * 8;
        const transient = Math.exp(-dCenter * dCenter) * Math.sin(dCenter * 5 - t * 9) * (0.25 + e * 0.85);
        const y = cy + 16 + transient * (h * 0.24);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Tactile Keycap / Switch Housing
      const capW = 54, capH = 24;
      ctx.strokeStyle = rgba(pal.mid, 0.45);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - capW / 2 - 4, cy - 18, capW + 8, capH + 10, 7);
      ctx.stroke();

      ctx.fillStyle = e > 0.35 ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.78);
      ctx.beginPath();
      ctx.roundRect(cx - capW / 2, cy - 22 + pressY, capW, capH, 6);
      ctx.fill();

      // Ripple ring on snap
      if (e > 0.05) {
        ctx.strokeStyle = rgba(pal.hi, e * 0.85);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 10 + pressY, 18 + (1 - e) * 32, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 2. TOGGLE: Bi-Stable Magnetic Latch Switch & Field Lines
    _renderToggle(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const trackW = 84, trackH = 34;
      const tx = cx - trackW / 2, ty = cy - trackH / 2;
      const knobX = lerp(tx + 17, tx + trackW - 17, this.toggleAnim);

      // Magnetic field arcs around the track
      for (let m = -1; m <= 1; m += 2) {
        ctx.strokeStyle = rgba(pal.mid, 0.22 + this.energy * 0.35);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(knobX, cy, 22 + Math.abs(m) * 7 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer pill track
      ctx.fillStyle = rgba(pal.mid, 0.14 + this.toggleAnim * 0.14);
      ctx.strokeStyle = rgba(pal.hi, 0.55 + this.energy * 0.45);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tx, ty, trackW, trackH, trackH / 2);
      ctx.fill();
      ctx.stroke();

      // Magnetic Latch Knob
      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      ctx.arc(knobX, cy, 11.5 + this.energy * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. CHIME: Glassy Harmonic Triad Bell Rings (C5 - G5 - E6)
    _renderChime(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const e = this.energy;
      const notes = [
        { x: cx - 44, r: 16, freq: 2.2, label: 'C5' },
        { x: cx,      r: 21, freq: 3.1, label: 'G5' },
        { x: cx + 44, r: 16, freq: 4.2, label: 'E6' }
      ];

      // Connecting harmonic chord beam
      ctx.strokeStyle = rgba(pal.mid, 0.28 + e * 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(notes[0].x, cy);
      ctx.lineTo(notes[2].x, cy);
      ctx.stroke();

      notes.forEach((n, idx) => {
        const delayE = Math.max(0, e - idx * 0.12);
        const pulseR = n.r * (0.9 + delayE * 0.45 + 0.06 * Math.sin(t * n.freq));

        // Outer shimmer halo
        ctx.strokeStyle = rgba(pal.hi, 0.25 + delayE * 0.7);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(n.x, cy, pulseR * 1.35, 0, Math.PI * 2);
        ctx.stroke();

        // Resonant bell core
        ctx.fillStyle = delayE > 0.25 ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.75);
        ctx.beginPath();
        ctx.arc(n.x, cy, 4.5 + delayE * 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 4. AI: Polyphonic Agent Completion Shimmer & Synaptic Convergence
    _renderAI(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const e = this.energy;
      const nodes = 5;
      const radius = Math.min(w, h) * 0.33;

      for (let i = 0; i < nodes; i++) {
        const a = (i / nodes) * Math.PI * 2 + t * (0.6 + e * 1.4);
        const r = radius * (0.85 - e * 0.22 + 0.1 * Math.sin(t * 3 + i));
        const nx = cx + Math.cos(a) * r;
        const ny = cy + Math.sin(a) * r;

        ctx.strokeStyle = rgba(pal.mid, 0.35 + e * 0.55);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.fillStyle = rgba(pal.hi, 0.92);
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2 + e * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central AI Spark / Star
      const starR = 8 + e * 7;
      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? starR : starR * 0.38;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    // 5. TYPING: Mechanical Keycap Matrix & Acoustic Thock Wave
    _renderTyping(ctx, w, h, t, pal) {
      const cols = 7, rows = 2;
      const padX = w * 0.13, padY = h * 0.26;
      const gap = 5;
      const cellW = (w - padX * 2 - (cols - 1) * gap) / cols;
      const cellH = (h - padY * 2 - (rows - 1) * gap) / rows;

      const activeIdx = this.mouse.active
        ? Math.floor(this.mouse.x * cols) + Math.floor(this.mouse.y * rows) * cols
        : Math.floor((t * 4.5) % (cols * rows));

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const isHot = idx === activeIdx;
          const x = padX + c * (cellW + gap);
          const y = padY + r * (cellH + gap) + (isHot ? 2.5 : 0);

          ctx.fillStyle = isHot ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.18);
          ctx.strokeStyle = isHot ? rgba(pal.hi, 1) : rgba(pal.mid, 0.38);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x, y, cellW, cellH, 4);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // 6. WHOOSH: Aerodynamic Bandpass Airflow Streamlines
    _renderWhoosh(ctx, w, h, t, pal) {
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const lanes = 5;
      const e = this.energy;

      for (let i = 0; i < lanes; i++) {
        const frac = (i / (lanes - 1)) - 0.5;
        const baseY = h / 2 + frac * (h * 0.52);

        ctx.strokeStyle = i === 2 ? rgba(pal.hi, 0.92) : rgba(pal.mid, 0.45 + e * 0.35);
        ctx.lineWidth = i === 2 ? 1.8 : 1.2;
        ctx.beginPath();

        for (let s = 0; s <= 40; s++) {
          const u = s / 40;
          const x = padX + u * usableW;
          const pinch = 1 - 0.55 * Math.sin(u * Math.PI) * (0.4 + e * 0.6);
          const wave = Math.sin(u * Math.PI * 2.5 - t * (6 + e * 8) + i) * 5;
          const y = h / 2 + (baseY - h / 2) * pinch + wave;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // 7. PULSE: Resonant Sonar Notification Ping & Echo Tap
    _renderPulse(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const maxR = Math.min(w, h) * 0.44;
      const e = this.energy;

      this.ripples.forEach((rp) => {
        if (!this.paused) {
          rp.r += (0.006 + e * 0.015) * this.speedMult;
          if (rp.r > 1) rp.r -= 1;
        }
        const alpha = (1 - rp.r) * (0.55 + e * 0.45);
        ctx.strokeStyle = rp.r < 0.35 ? rgba(pal.hi, alpha) : rgba(pal.mid, alpha);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, rp.r * maxR, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Central notification beacon
      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      ctx.arc(cx, cy, 5 + e * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. ERROR: Damped Low-End Friction Saw Wave & Shake
    _renderError(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const e = this.energy;
      const shakeX = Math.sin(t * 48) * e * 7;

      // Damped saw-tooth transient
      const padX = w * 0.12;
      const usableW = w - padX * 2;
      ctx.strokeStyle = rgba(pal.hi, 0.88);
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const x = padX + u * usableW + shakeX;
        const env = Math.sin(u * Math.PI);
        const saw = ((u * 7 - t * 4) % 1 - 0.5) * 2;
        const y = cy + saw * env * (12 + e * 24);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Friction bounds
      ctx.strokeStyle = rgba(pal.mid, 0.35 + e * 0.5);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx - 46 + shakeX, cy - 22, 92, 44, 8);
      ctx.stroke();
    }

    // 9. DIAL: 360-Degree Precision Rotary Detent Wheel
    _renderDial(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const outerR = Math.min(w, h) * 0.39;
      const innerR = outerR * 0.62;
      const ticks = 16;
      const e = this.energy;

      const activeAngle = this.mouse.active
        ? Math.atan2(this.mouse.ny, this.mouse.nx)
        : t * 1.4;
      const activeIdx = ((Math.floor(((activeAngle + Math.PI) / (Math.PI * 2)) * ticks) % ticks) + ticks) % ticks;

      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * Math.PI * 2 - Math.PI;
        const isCurrent = i === activeIdx;
        const r1 = innerR + (isCurrent ? -2 : 2);
        const r2 = outerR + (isCurrent ? 3 + e * 3 : 0);

        ctx.strokeStyle = isCurrent ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.42);
        ctx.lineWidth = isCurrent ? 2.4 : 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';

      // Rotary Encoder Cap
      ctx.strokeStyle = rgba(pal.mid, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Pointer dot on knob
      const dotR = innerR * 0.45;
      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(activeAngle) * dotR, cy + Math.sin(activeAngle) * dotR, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function getSnippet({ state = 'click', theme = 'pearl', profile = 'crisp', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);

    if (format === 'webcomponent') {
      return `<!-- 1. Include Tactile once (Zero MP3 files, 100% Web Audio Synth) -->
<script src="./tactile-core.js"><\/script>

<!-- 2. Add synthesized UI sound to ANY button or switch with data-tactile -->
<button data-tactile="${cleanState}">Trigger ${cleanState}</button>

<!-- 3. Or render the interactive haptic pad & visual transient -->
<tactile-core state="${cleanState}" theme="${theme}" width="${width}" height="${height}"></tactile-core>`;
    }

    if (format === 'react') {
      return `import './tactile-core.js';

export function TactileActionButton() {
  return (
    <button
      data-tactile="${cleanState}"
      onClick={() => window.Tactile?.play('${cleanState}')}
      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white"
    >
      Run Action (${cleanState})
    </button>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Tactile "${cleanState}" zero-MP3 synthesized UI sound & haptic feedback (profile: "${profile}", theme: "${theme}") to this project:
1. Copy \`tactile-core.js\` into the project and import it on the client.
2. Add \`data-tactile="${cleanState}"\` to interactive buttons/switches, or call \`window.Tactile.play('${cleanState}')\` programmatically.
3. Optional visual pad: \`<tactile-core state="${cleanState}" theme="${theme}" width="${width}" height="${height}"></tactile-core>\`.`;
    }

    // Standalone zero-dependency Web Audio synth snippet for this specific sound
    return `<button id="tactile-btn-${cleanState}" style="padding:10px 18px;border-radius:10px;background:#111522;color:#fff;border:1px solid rgba(255,255,255,0.18);cursor:pointer;font-family:monospace;">
  Play "${cleanState}" UI Sound (Zero MP3)
</button>
<script>
document.getElementById('tactile-btn-${cleanState}').addEventListener('click', function(){
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = window.__tactileCtx || (window.__tactileCtx = new AudioCtx());
  if (ctx.state === 'suspended') ctx.resume();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = '${cleanState === 'error' ? 'sawtooth' : 'sine'}';
  osc.frequency.setValueAtTime(${cleanState === 'error' ? 180 : cleanState === 'chime' ? 784 : 1350}, now);
  osc.frequency.exponentialRampToValueAtTime(${cleanState === 'error' ? 95 : cleanState === 'chime' ? 1174 : 240}, now + ${cleanState === 'chime' ? 0.24 : 0.045});
  g.gain.setValueAtTime(0.28, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + ${cleanState === 'chime' ? 0.26 : 0.05});
  osc.connect(g); g.connect(ctx.destination);
  osc.start(now); osc.stop(now + ${cleanState === 'chime' ? 0.28 : 0.055});
});
<\/script>`;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('tactile-core')) {
    class TactileCoreElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'width', 'height', 'size', 'paused', 'speed'];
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
            canvas { width: 100%; height: 100%; display: block; cursor: pointer; }
          </style>
          <canvas></canvas>
        `;
        const canvas = this.shadowRoot.querySelector('canvas');
        this.instance = new TactileInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'click',
          paused: this.getAttribute('paused') === 'true',
          speed: parseFloat(this.getAttribute('speed') || '1.0')
        });
      }
      attributeChangedCallback(name, oldVal, newVal) {
        if (!this.instance || oldVal === newVal) return;
        if (name === 'theme') this.instance.setTheme(newVal);
        if (name === 'state') this.instance.setState(newVal);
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
      trigger(playSound = true) { this.instance?.trigger(playSound); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define('tactile-core', TactileCoreElement);
  }

  global.Tactile = {
    Instance: TactileInstance,
    THEMES,
    getSnippet,
    play: (name, opts) => SynthEngine.play(name, opts),
    setProfile: (profile) => { SynthEngine.profile = profile || 'crisp'; },
    getProfile: () => SynthEngine.profile,
    setMuted: (muted) => { SynthEngine.muted = Boolean(muted); },
    isMuted: () => SynthEngine.muted
  };
})(window);
