/**
 * CIPHER | Interactive Kinetic Typography, Odometer Counters & API Key Redaction (<cipher-core>)
 * Pure Vanilla JS Web Component | Zero Dependencies
 *
 * 9 Interactive Typography & Data-Display Engines for SaaS Pricing, DevTools & AI UIs:
 *   scramble | odometer | redact | stream | glitch | flip | morph | binary | wave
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

  const DEFAULT_TEXTS = {
    scramble: 'ACCESS_GRANTED',
    odometer: '$149.00/MO',
    redact:   'sk-live-9f8a4c2e',
    stream:   ' Thinking -> Ready.',
    glitch:   'ZERO_DAY_SHIELD',
    flip:     '99.998% ONLINE',
    morph:    'SHIP_WITH_AI',
    binary:   '0x7F_VERIFIED',
    wave:     'KINETIC_TYPE'
  };

  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+<>?/|';
  const HEX_CHARS = '0123456789ABCDEF';

  const STATE_ALIASES = {
    decrypt: 'scramble',
    matrix: 'scramble',
    counter: 'odometer',
    price: 'odometer',
    secret: 'redact',
    apikey: 'redact',
    spoiler: 'redact',
    typewriter: 'stream',
    token: 'stream',
    cyber: 'glitch',
    board: 'flip',
    splitflap: 'flip',
    cycle: 'morph',
    hex: 'binary',
    magnetic: 'wave'
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'scramble';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class CipherInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.customText = options.text || '';
      this.paused = Boolean(options.paused);
      this.speedMult = options.speed || 1.0;

      this.rawTime = 0;
      this.lastTs = performance.now();
      this.mouse = { x: 0.5, y: 0.5, nx: 0, ny: 0, active: false };

      this.progress = 0;      // 0 -> 1 decode/reveal progress
      this.cycleTimer = 0;
      this.odometerPhase = 0;
      this.odometerAlt = false;
      this.morphIdx = 0;
      this.morphWords = ['BUILD_FASTER', 'SCALE_GLOBAL', 'SHIP_WITH_AI', 'ZERO_LATENCY'];

      this._initData();
      this._bindEvents();
      this._loop = this._loop.bind(this);
      this._raf = requestAnimationFrame(this._loop);
    }

    getText() {
      if (this.customText && this.customText.trim().length > 0) {
        return this.customText.trim().slice(0, 18);
      }
      return DEFAULT_TEXTS[this.state] || 'CIPHER_CORE';
    }

    _initData() {
      this.progress = 0.05;
      this.redactParticles = Array.from({ length: 44 }, (_, i) => ({
        x: (i / 44) + (Math.random() - 0.5) * 0.04,
        y: 0.25 + (i % 5) * 0.12,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        size: 1.3 + (i % 3) * 0.6,
        phase: i * 0.7
      }));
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
        this.trigger();
      };

      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);
      this.canvas.addEventListener('mousedown', this._onDown);
    }

    trigger() {
      this.progress = 0;
      this.cycleTimer = 0;
      this.odometerAlt = !this.odometerAlt;
      this.morphIdx = (this.morphIdx + 1) % this.morphWords.length;
    }

    setTheme(theme) {
      if (THEMES[theme]) this.theme = theme;
    }

    setState(state) {
      this.state = normalizeState(state);
      this.trigger();
    }

    setText(text) {
      this.customText = text || '';
      this.trigger();
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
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
        this.progress = Math.min(1, this.progress + dt * 0.72 * this.speedMult);
        this.cycleTimer += dt * this.speedMult;

        // Auto re-trigger cycle every 4.2s so the gallery stays dynamic
        if (this.cycleTimer > 4.2) {
          this.cycleTimer = 0;
          this.progress = 0;
          this.odometerAlt = !this.odometerAlt;
          this.morphIdx = (this.morphIdx + 1) % this.morphWords.length;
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
        case 'scramble': this._renderScramble(ctx, w, h, t, pal); break;
        case 'odometer': this._renderOdometer(ctx, w, h, t, pal); break;
        case 'redact':   this._renderRedact(ctx, w, h, t, pal); break;
        case 'stream':   this._renderStream(ctx, w, h, t, pal); break;
        case 'glitch':   this._renderGlitch(ctx, w, h, t, pal); break;
        case 'flip':     this._renderFlip(ctx, w, h, t, pal); break;
        case 'morph':    this._renderMorph(ctx, w, h, t, pal); break;
        case 'binary':   this._renderBinary(ctx, w, h, t, pal); break;
        case 'wave':     this._renderWave(ctx, w, h, t, pal); break;
        default:         this._renderScramble(ctx, w, h, t, pal); break;
      }

      ctx.restore();
    }

    // Compact 18x18 Glyph Pill Renderer
    _renderMini(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      ctx.strokeStyle = rgba(pal.mid, 0.45);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(2, 2, w - 4, h - 4, 4);
      ctx.stroke();

      const charIdx = Math.floor(t * 7) % 16;
      const glyph = this.progress < 0.85 ? HEX_CHARS[charIdx] : '#';
      ctx.fillStyle = rgba(pal.hi, 0.95);
      ctx.font = `600 ${Math.round(h * 0.56)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, cx, cy + 0.5);
    }

    // 1. SCRAMBLE: Cryptographic Terminal Glyph Resolver
    _renderScramble(ctx, w, h, t, pal) {
      const str = this.getText();
      const len = str.length;
      const cx = w / 2, cy = h / 2;
      const fontSize = Math.min(17, Math.floor((w * 0.82) / Math.max(8, len * 0.66)));

      // Top & bottom subtle scan brackets
      ctx.strokeStyle = rgba(pal.mid, 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.1, cy - 22);
      ctx.lineTo(w * 0.9, cy - 22);
      ctx.moveTo(w * 0.1, cy + 22);
      ctx.lineTo(w * 0.9, cy + 22);
      ctx.stroke();

      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const charW = fontSize * 0.65;
      const totalW = len * charW;
      const startX = cx - totalW / 2 + charW / 2;

      for (let i = 0; i < len; i++) {
        const x = startX + i * charW;
        const charThreshold = (i / Math.max(1, len - 1)) * 0.72 + 0.15;

        // Hovering near a character scrambles it locally
        let localScramble = this.progress < charThreshold;
        if (this.mouse.active && Math.abs(x / w - this.mouse.x) < 0.11) {
          localScramble = true;
        }

        if (!localScramble) {
          ctx.fillStyle = rgba(pal.hi, 0.96);
          ctx.fillText(str[i], x, cy);
        } else {
          const randIdx = Math.floor((t * 24 + i * 7) % GLYPHS.length);
          ctx.fillStyle = rgba(pal.mid, 0.32);
          ctx.fillRect(x - charW * 0.42, cy - fontSize * 0.58, charW * 0.84, fontSize * 1.16);
          ctx.fillStyle = rgba(pal.hi, 0.88);
          ctx.fillText(GLYPHS[randIdx], x, cy);
        }
      }
    }

    // 2. ODOMETER: Rolling Mechanical Pricing & Telemetry Counter Drums
    _renderOdometer(ctx, w, h, t, pal) {
      const primary = this.customText ? this.getText() : (this.odometerAlt ? '$119.00/MO' : '$149.00/MO');
      const altStr  = this.customText ? this.getText().replace(/[0-9]/g, d => String((Number(d) + 3) % 10)) : '$119.00/MO';
      const len = primary.length;
      const cx = w / 2, cy = h / 2;
      const cellW = Math.min(19, (w * 0.84) / Math.max(7, len));
      const cellH = 34;
      const totalW = len * cellW;
      const startX = cx - totalW / 2;

      ctx.font = `600 ${Math.round(cellW * 0.82)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < len; i++) {
        const x = startX + i * cellW;
        const ch = primary[i];
        const prevCh = altStr[i] || ch;
        const isDigit = /[0-9]/.test(ch);

        // Individual drum housing
        ctx.fillStyle = rgba(pal.mid, 0.10);
        ctx.strokeStyle = rgba(pal.mid, 0.28);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + 1, cy - cellH / 2, cellW - 2, cellH, 4);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 1, cy - cellH / 2, cellW - 2, cellH);
        ctx.clip();

        // Smooth spring roll animation
        const delay = i * 0.05;
        const localP = Math.max(0, Math.min(1, (this.progress - delay) / 0.55));
        const ease = 1 - Math.pow(1 - localP, 3);
        const offset = isDigit ? (1 - ease) * cellH : 0;

        if (isDigit && localP < 0.99) {
          ctx.fillStyle = rgba(pal.mid, 0.55);
          ctx.fillText(prevCh, x + cellW / 2, cy - cellH + offset);
        }

        ctx.fillStyle = rgba(pal.hi, 0.98);
        ctx.fillText(ch, x + cellW / 2, cy + offset);
        ctx.restore();
      }
    }

    // 3. REDACT: API Key & Secret Particle Privacy Shield (Parts around cursor!)
    _renderRedact(ctx, w, h, t, pal) {
      const secret = this.getText();
      const len = secret.length;
      const cx = w / 2, cy = h / 2;
      const fontSize = Math.min(15, Math.floor((w * 0.80) / Math.max(10, len * 0.65)));
      const charW = fontSize * 0.64;
      const totalW = len * charW;
      const startX = cx - totalW / 2 + charW / 2;

      // Secret box pill frame
      const boxW = totalW + 24, boxH = 36;
      ctx.fillStyle = rgba(pal.mid, 0.08);
      ctx.strokeStyle = rgba(pal.mid, 0.32);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const revealCenter = this.mouse.active ? this.mouse.x : (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.4)));

      for (let i = 0; i < len; i++) {
        const x = startX + i * charW;
        const normX = x / w;
        const dist = Math.abs(normX - revealCenter);
        const isPrefix = i < 3; // Keep 'sk-' visible
        const revealed = isPrefix || dist < 0.14;

        if (revealed) {
          ctx.fillStyle = rgba(pal.hi, 0.96);
          ctx.fillText(secret[i], x, cy);
        } else {
          ctx.fillStyle = rgba(pal.mid, 0.55);
          ctx.fillText('•', x, cy);
        }
      }

      // Shimmering privacy particle veil over unrevealed region
      this.redactParticles.forEach((p) => {
        const px = cx - boxW / 2 + 12 + ((p.x + t * 0.08) % 1) * (boxW - 24);
        const py = cy + Math.sin(t * 3 + p.phase) * 10;
        const dist = Math.abs(px / w - revealCenter);
        if (dist > 0.12) {
          ctx.fillStyle = rgba(pal.hi, 0.35 + 0.35 * Math.sin(t * 5 + p.phase));
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // 4. STREAM: LLM Token Chunk Emitter with Glowing Semantic Cursor
    _renderStream(ctx, w, h, t, pal) {
      const str = this.getText();
      const visibleChars = Math.max(1, Math.floor(this.progress * str.length));
      const sub = str.slice(0, visibleChars);

      const cx = w / 2, cy = h / 2;
      const fontSize = Math.min(15, Math.floor((w * 0.78) / Math.max(10, str.length * 0.64)));
      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const fullW = ctx.measureText(str).width;
      const startX = cx - fullW / 2;
      const currentW = ctx.measureText(sub).width;

      // Token chunk bounding boxes
      ctx.fillStyle = rgba(pal.mid, 0.14);
      ctx.beginPath();
      ctx.roundRect(startX - 4, cy - 12, currentW + 8, 24, 4);
      ctx.fill();

      ctx.fillStyle = rgba(pal.hi, 0.96);
      ctx.fillText(sub, startX, cy);

      // Glowing semantic block cursor at the head of the stream
      const cursorX = startX + currentW + 4;
      const blink = this.progress < 0.98 ? 1 : (0.5 + 0.5 * Math.sin(t * 8));
      ctx.fillStyle = rgba(pal.hi, 0.95 * blink);
      ctx.beginPath();
      ctx.roundRect(cursorX, cy - 9, 7, 18, 2);
      ctx.fill();
    }

    // 5. GLITCH: Precision Horizontal Scanline Displacement
    _renderGlitch(ctx, w, h, t, pal) {
      const str = this.getText();
      const cx = w / 2, cy = h / 2;
      const fontSize = Math.min(16, Math.floor((w * 0.82) / Math.max(9, str.length * 0.65)));
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const burst = (this.progress < 0.45 || this.mouse.active || Math.sin(t * 7) > 0.78) ? 1 : 0.15;
      const slices = [
        { y: cy - 14, h: 9,  shift: Math.sin(t * 32) * 8 * burst },
        { y: cy - 5,  h: 10, shift: -Math.cos(t * 27) * 6 * burst },
        { y: cy + 5,  h: 10, shift: Math.sin(t * 41 + 1) * 7 * burst }
      ];

      slices.forEach((sl, idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, sl.y, w, sl.h);
        ctx.clip();

        if (burst > 0.5 && idx === 1) {
          ctx.fillStyle = rgba(pal.mid, 0.55);
          ctx.fillText(str, cx - sl.shift * 1.4, cy);
        }
        ctx.fillStyle = rgba(pal.hi, 0.96);
        ctx.fillText(str, cx + sl.shift, cy);
        ctx.restore();
      });

      // Scanline bar
      const scanY = (h * 0.25) + ((t * 45) % (h * 0.5));
      ctx.fillStyle = rgba(pal.mid, 0.18);
      ctx.fillRect(w * 0.12, scanY, w * 0.76, 1.2);
    }

    // 6. FLIP: Mechanical Solari Split-Flap Airport Status Board
    _renderFlip(ctx, w, h, t, pal) {
      const str = this.getText().slice(0, 12);
      const len = str.length;
      const cx = w / 2, cy = h / 2;
      const cardW = Math.min(19, (w * 0.86) / Math.max(8, len));
      const cardH = 30;
      const gap = 2;
      const totalW = len * cardW + (len - 1) * gap;
      const startX = cx - totalW / 2;

      ctx.font = `700 ${Math.round(cardW * 0.78)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < len; i++) {
        const x = startX + i * (cardW + gap);
        const charThreshold = (i / Math.max(1, len - 1)) * 0.65 + 0.2;
        const flipping = this.progress < charThreshold;
        const displayChar = flipping
          ? GLYPHS[Math.floor((t * 20 + i * 5) % GLYPHS.length)]
          : str[i];

        // Split-flap card background
        ctx.fillStyle = flipping ? rgba(pal.mid, 0.24) : rgba(pal.mid, 0.12);
        ctx.strokeStyle = rgba(pal.mid, 0.36);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x, cy - cardH / 2, cardW, cardH, 3);
        ctx.fill();
        ctx.stroke();

        // Character
        ctx.fillStyle = rgba(pal.hi, 0.96);
        ctx.fillText(displayChar, x + cardW / 2, cy + 0.5);

        // Mechanical horizontal hinge split line across middle
        ctx.fillStyle = 'rgba(6, 7, 11, 0.85)';
        ctx.fillRect(x, cy - 0.6, cardW, 1.2);
      }
    }

    // 7. MORPH: Smooth Kinetic Word Transition
    _renderMorph(ctx, w, h, t, pal) {
      const wordA = this.customText ? this.getText() : this.morphWords[this.morphIdx];
      const wordB = this.customText ? this.getText() : this.morphWords[(this.morphIdx + 1) % this.morphWords.length];
      const cx = w / 2, cy = h / 2;
      const fontSize = Math.min(17, Math.floor((w * 0.80) / Math.max(9, Math.max(wordA.length, wordB.length) * 0.65)));

      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const p = Math.min(1, this.progress * 1.45);
      const ease = 1 - Math.pow(1 - p, 3);

      if (ease < 0.98) {
        ctx.fillStyle = rgba(pal.mid, (1 - ease) * 0.75);
        ctx.fillText(wordA, cx, cy - ease * 14);
      }

      ctx.fillStyle = rgba(pal.hi, Math.min(1, ease * 1.15));
      ctx.fillText(wordB, cx, cy + (1 - ease) * 14);

      // Subtle kinetic underline progress bar
      const barW = w * 0.46;
      ctx.fillStyle = rgba(pal.mid, 0.18);
      ctx.fillRect(cx - barW / 2, cy + 20, barW, 1.5);
      ctx.fillStyle = rgba(pal.hi, 0.85);
      ctx.fillRect(cx - barW / 2, cy + 20, barW * ease, 1.5);
    }

    // 8. BINARY: Live Hexadecimal & Bit-Stream ASCII Decoder
    _renderBinary(ctx, w, h, t, pal) {
      const str = this.getText().slice(0, 12);
      const len = str.length;
      const cx = w / 2, cy = h / 2;
      const colW = Math.min(18, (w * 0.82) / Math.max(8, len));
      const totalW = len * colW;
      const startX = cx - totalW / 2 + colW / 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < len; i++) {
        const x = startX + i * colW;
        const code = str.charCodeAt(i);
        const hex = code.toString(16).toUpperCase().padStart(2, '0');
        const locked = this.progress > (i / len) * 0.7 + 0.15;

        // Top row: Live Hex code
        ctx.font = `500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        ctx.fillStyle = locked ? rgba(pal.mid, 0.65) : rgba(pal.hi, 0.85);
        const liveHex = locked ? hex : HEX_CHARS[Math.floor((t * 18 + i) % 16)] + HEX_CHARS[Math.floor((t * 23 + i * 3) % 16)];
        ctx.fillText(liveHex, x, cy - 16);

        // Middle connector tick
        ctx.strokeStyle = rgba(pal.mid, locked ? 0.35 : 0.7);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, cy - 8);
        ctx.lineTo(x, cy - 3);
        ctx.stroke();

        // Bottom row: Resolved ASCII character
        ctx.font = `700 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        ctx.fillStyle = locked ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.35);
        ctx.fillText(locked ? str[i] : '·', x, cy + 10);
      }
    }

    // 9. WAVE: Magnetic Harmonic Floating Typography
    _renderWave(ctx, w, h, t, pal) {
      const str = this.getText().slice(0, 14);
      const len = str.length;
      const cx = w / 2, cy = h / 2;
      const charW = Math.min(15, (w * 0.80) / Math.max(8, len));
      const totalW = len * charW;
      const startX = cx - totalW / 2 + charW / 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < len; i++) {
        const x = startX + i * charW;
        const normX = x / w;
        const distMouse = this.mouse.active ? Math.abs(normX - this.mouse.x) : 1;
        const magneticBoost = this.mouse.active ? Math.exp(-Math.pow(distMouse / 0.16, 2)) : 0;

        const yOff = Math.sin(t * 3.8 - i * 0.55) * (5 + magneticBoost * 11);
        const scale = 1 + magneticBoost * 0.32;

        ctx.save();
        ctx.translate(x, cy + yOff);
        ctx.scale(scale, scale);
        ctx.font = `700 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        ctx.fillStyle = magneticBoost > 0.35 ? rgba(pal.hi, 1) : rgba(pal.hi, 0.85);
        ctx.fillText(str[i], 0, 0);
        ctx.restore();

        // Subtle baseline reflection dot
        ctx.fillStyle = rgba(pal.mid, 0.25 + magneticBoost * 0.45);
        ctx.beginPath();
        ctx.arc(x, cy + 20, 1.2 + magneticBoost * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function getSnippet({ state = 'scramble', theme = 'pearl', text = '', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);
    const sampleText = (text && text.trim()) || DEFAULT_TEXTS[cleanState] || 'ACCESS_GRANTED';
    const pal = THEMES[theme] || THEMES.pearl;

    if (format === 'webcomponent') {
      return `<!-- 1. Include Cipher once -->
<script src="./cipher-core.js"><\/script>

<!-- 2. Render kinetic text, rolling price odometer, or redacted API key -->
<cipher-core state="${cleanState}" theme="${theme}" text="${sampleText}" width="${width}" height="${height}"></cipher-core>

<!-- Compact inline glyph badge (18px) -->
<cipher-core state="${cleanState}" theme="${theme}" width="18" height="18"></cipher-core>`;
    }

    if (format === 'react') {
      return `import './cipher-core.js';

export function KineticTextCard() {
  return (
    <div className="rounded-2xl bg-[#090b11] border border-white/10 p-4">
      <cipher-core
        state="${cleanState}"
        theme="${theme}"
        text="${sampleText}"
        width="${width}"
        height="${height}"
      />
    </div>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Cipher "${cleanState}" kinetic typography & data display component (theme: "${theme}", text: "${sampleText}") to this project:
1. Copy \`cipher-core.js\` into the project and import it on the client.
2. Render \`<cipher-core state="${cleanState}" theme="${theme}" text="${sampleText}" width="${width}" height="${height}"></cipher-core>\` inside the pricing card, API key vault, or hero banner.
3. Update the \`text\` attribute dynamically to trigger smooth odometer rolls or cryptographic decryption.`;
    }

    // Standalone zero-dependency HTML/JS text scramble snippet
    return `<span id="cipher-${cleanState}" style="font-family:monospace;font-weight:700;font-size:18px;color:rgb(${pal.hi});letter-spacing:0.04em;cursor:pointer;">${sampleText}</span>
<script>
(function(){
  const el = document.getElementById('cipher-${cleanState}'), target = el.textContent;
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*';
  function run(){
    let frame = 0;
    const id = setInterval(() => {
      el.textContent = target.split('').map((ch, i) => i < frame / 2 ? ch : glyphs[Math.floor(Math.random()*glyphs.length)]).join('');
      if (++frame > target.length * 2) clearInterval(id);
    }, 32);
  }
  el.addEventListener('mouseenter', run);
  run();
})();
<\/script>`;
  }

  function defineCipherElement(tagName) {
    if (typeof customElements === 'undefined' || customElements.get(tagName)) return;
    class CipherElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'text', 'width', 'height', 'size', 'paused', 'speed'];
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
        this.instance = new CipherInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'scramble',
          text: this.getAttribute('text') || '',
          paused: this.getAttribute('paused') === 'true',
          speed: parseFloat(this.getAttribute('speed') || '1.0')
        });
      }
      attributeChangedCallback(name, oldVal, newVal) {
        if (!this.instance || oldVal === newVal) return;
        if (name === 'theme') this.instance.setTheme(newVal);
        if (name === 'state') this.instance.setState(newVal);
        if (name === 'text') this.instance.setText(newVal);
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
      setText(txt) { this.setAttribute('text', txt); }
      trigger() { this.instance?.trigger(); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define(tagName, CipherElement);
  }

  defineCipherElement('cipher-core');
  defineCipherElement('cipher-text');

  global.Cipher = {
    Instance: CipherInstance,
    THEMES,
    DEFAULT_TEXTS,
    getSnippet
  };
})(window);
