/**
 * AETHER | Ambient Hero Backgrounds, Volumetric Shaders & Atmospheric Canvases (<aether-core>)
 * Pure Vanilla JS Web Component | Zero Dependencies
 *
 * 9 Interactive Ambient Backgrounds for SaaS Hero Sections, Login Screens & Bento Cards:
 *   aurora | horizon | spotlight | starfield | topography | vortex | matrix | caustics | nebula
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
    gradient: 'aurora',
    mesh: 'aurora',
    grid: 'horizon',
    perspective: 'horizon',
    beam: 'spotlight',
    ray: 'spotlight',
    stars: 'starfield',
    warp: 'starfield',
    contour: 'topography',
    terrain: 'topography',
    galaxy: 'vortex',
    singularity: 'vortex',
    rain: 'matrix',
    drops: 'matrix',
    water: 'caustics',
    refraction: 'caustics',
    cosmos: 'nebula',
    constellation: 'nebula'
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'aurora';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class AetherInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.intensity = options.intensity || 'balanced'; // 'subtle' | 'balanced' | 'vivid'
      this.paused = Boolean(options.paused);
      this.speedMult = options.speed || 1.0;

      this.rawTime = 0;
      this.lastTs = performance.now();
      this.mouse = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, active: false };
      this.pulse = 0;
      this._visible = true;

      this._initData();
      this._bindEvents();
      if (typeof IntersectionObserver !== 'undefined') {
        this._io = new IntersectionObserver((entries) => {
          for (const e of entries) this._visible = e.isIntersecting;
        }, { rootMargin: '80px' });
        this._io.observe(this.canvas);
      }
      this._loop = this._loop.bind(this);
      this._raf = requestAnimationFrame(this._loop);
    }

    _initData() {
      // Stars for starfield & nebula
      this.stars = Array.from({ length: 48 }, (_, i) => ({
        x: ((i * 37) % 97) / 97,
        y: ((i * 53) % 89) / 89,
        z: 0.15 + ((i * 19) % 83) / 83 * 0.85,
        size: 0.8 + (i % 3) * 0.65,
        phase: i * 0.7
      }));

      // Matrix photonic rain columns
      this.rainCols = Array.from({ length: 18 }, (_, i) => ({
        x: (i + 0.5) / 18,
        y: ((i * 29) % 100) / 100,
        speed: 0.28 + (i % 5) * 0.11,
        len: 0.22 + (i % 3) * 0.12
      }));

      // Spotlight dust motes
      this.motes = Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 41) % 97) / 97,
        y: ((i * 67) % 89) / 89,
        vx: (i % 2 === 0 ? 1 : -1) * (0.02 + (i % 4) * 0.01),
        vy: -0.03 - (i % 3) * 0.015,
        r: 1.0 + (i % 3) * 0.55
      }));
    }

    _bindEvents() {
      this._onMove = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        this.mouse.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        this.mouse.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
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
    }

    setTheme(theme) {
      if (THEMES[theme]) this.theme = theme;
    }

    setState(state) {
      this.state = normalizeState(state);
    }

    setIntensity(intensity) {
      this.intensity = intensity || 'balanced';
    }

    _alphaMult() {
      if (this.intensity === 'subtle') return 0.62;
      if (this.intensity === 'vivid') return 1.38;
      return 1.0;
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
      if (this._io) this._io.disconnect();
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
      this.canvas.removeEventListener('mousedown', this._onDown);
    }

    _loop(now) {
      this._raf = requestAnimationFrame(this._loop);
      if (!this._visible || this.canvas.offsetParent === null) {
        this.lastTs = now;
        return;
      }

      const dt = Math.min((now - this.lastTs) / 1000, 0.1);
      this.lastTs = now;

      if (!this.paused) {
        this.rawTime += dt * this.speedMult;
        this.pulse = Math.max(0, this.pulse - dt * 1.8);
      }

      // Smooth cursor interpolation for fluid atmospheric parallax
      const targetX = this.mouse.active ? this.mouse.x : (0.5 + 0.25 * Math.cos(this.rawTime * 0.7));
      const targetY = this.mouse.active ? this.mouse.y : (0.5 + 0.20 * Math.sin(this.rawTime * 0.9));
      this.mouse.sx = lerp(this.mouse.sx, targetX, Math.min(1, dt * 6));
      this.mouse.sy = lerp(this.mouse.sy, targetY, Math.min(1, dt * 6));

      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const w = rect.width;
      const h = rect.height;
      const baseDpr = Math.min(global.devicePixelRatio || 1, 2);
      const dpr = (w > 600 || h > 350) ? Math.min(baseDpr, 1.25) : baseDpr;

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
      const am = this._alphaMult();

      if (Math.min(w, h) <= 36) {
        this._renderMini(ctx, w, h, t, pal, am);
        ctx.restore();
        return;
      }

      switch (this.state) {
        case 'aurora':     this._renderAurora(ctx, w, h, t, pal, am); break;
        case 'horizon':    this._renderHorizon(ctx, w, h, t, pal, am); break;
        case 'spotlight':  this._renderSpotlight(ctx, w, h, t, pal, am); break;
        case 'starfield':  this._renderStarfield(ctx, w, h, t, pal, am); break;
        case 'topography': this._renderTopography(ctx, w, h, t, pal, am); break;
        case 'vortex':     this._renderVortex(ctx, w, h, t, pal, am); break;
        case 'matrix':     this._renderMatrix(ctx, w, h, t, pal, am); break;
        case 'caustics':   this._renderCaustics(ctx, w, h, t, pal, am); break;
        case 'nebula':     this._renderNebula(ctx, w, h, t, pal, am); break;
        default:           this._renderAurora(ctx, w, h, t, pal, am); break;
      }

      ctx.restore();
    }

    // Compact 18x18 Ambient Shader Swatch Pill
    _renderMini(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const r = Math.min(w, h) * 0.44;
      const gx = cx + Math.cos(t * 2) * r * 0.35;
      const gy = cy + Math.sin(t * 2) * r * 0.35;

      const grad = ctx.createRadialGradient(gx, gy, 1, cx, cy, r);
      grad.addColorStop(0, rgba(pal.hi, 0.95));
      grad.addColorStop(0.55, rgba(pal.mid, 0.55));
      grad.addColorStop(1, rgba(pal.dim, 0.05));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. AURORA: Liquid Mesh Gradient Orbs & Flowing Caustic Ribbons
    _renderAurora(ctx, w, h, t, pal, am) {
      // Soft radial mesh glow lobes
      const lobes = [
        { x: this.mouse.sx * w, y: this.mouse.sy * h, r: Math.max(w, h) * 0.55, col: pal.mid, a: 0.24 * am },
        { x: w * (0.5 + 0.32 * Math.sin(t * 0.8)), y: h * (0.45 + 0.25 * Math.cos(t * 1.1)), r: Math.max(w, h) * 0.45, col: pal.hi, a: 0.16 * am }
      ];

      lobes.forEach((lb) => {
        const g = ctx.createRadialGradient(lb.x, lb.y, 2, lb.x, lb.y, lb.r);
        g.addColorStop(0, rgba(lb.col, lb.a));
        g.addColorStop(1, rgba(lb.col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });

      // Flowing aurora silk ribbons
      const ribbons = 4;
      for (let r = 0; r < ribbons; r++) {
        const baseY = h * (0.28 + r * 0.15);
        ctx.strokeStyle = r === 1 ? rgba(pal.hi, (0.72 + this.pulse * 0.25) * am) : rgba(pal.mid, (0.35 + r * 0.08) * am);
        ctx.lineWidth = r === 1 ? 1.8 : 1.2;
        ctx.beginPath();

        for (let s = 0; s <= 44; s++) {
          const u = s / 44;
          const x = u * w;
          const cursorPull = (this.mouse.sy - 0.5) * 28 * Math.exp(-Math.pow((u - this.mouse.sx) / 0.28, 2));
          const y = baseY + Math.sin(u * Math.PI * 2.2 + t * (1.2 + r * 0.25) + r) * (14 + this.pulse * 10) + cursorPull;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // 2. HORIZON: 3D Perspective Synth-Grid & Glowing Horizon Sun-Line
    _renderHorizon(ctx, w, h, t, pal, am) {
      const horizonY = h * (0.32 + (this.mouse.sy - 0.5) * 0.14);
      const vanishX = w * (0.5 + (this.mouse.sx - 0.5) * 0.35);

      // Horizon atmospheric glow
      const g = ctx.createRadialGradient(vanishX, horizonY, 2, vanishX, horizonY, w * 0.55);
      g.addColorStop(0, rgba(pal.hi, 0.28 * am));
      g.addColorStop(0.45, rgba(pal.mid, 0.12 * am));
      g.addColorStop(1, rgba(pal.mid, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Horizon divider line
      ctx.strokeStyle = rgba(pal.hi, 0.78 * am);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.06, horizonY);
      ctx.lineTo(w * 0.94, horizonY);
      ctx.stroke();

      // Perspective radial rays from vanishing point
      const rays = 11;
      for (let i = 0; i < rays; i++) {
        const frac = (i / (rays - 1)) - 0.5;
        const botX = w / 2 + frac * w * 1.65;
        ctx.strokeStyle = Math.abs(frac) < 0.15 ? rgba(pal.hi, 0.45 * am) : rgba(pal.mid, 0.24 * am);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(botX, h);
        ctx.stroke();
      }

      // Forward-scrolling horizontal depth lines (exponential perspective spacing)
      const rows = 7;
      const scroll = (t * 0.65) % 1;
      for (let r = 0; r < rows; r++) {
        const norm = (r + scroll) / rows;
        const depthY = horizonY + Math.pow(norm, 2.1) * (h - horizonY);
        ctx.strokeStyle = rgba(pal.mid, norm * 0.55 * am);
        ctx.lineWidth = 0.8 + norm * 0.8;
        ctx.beginPath();
        ctx.moveTo(w * (0.25 - norm * 0.22), depthY);
        ctx.lineTo(w * (0.75 + norm * 0.22), depthY);
        ctx.stroke();
      }
    }

    // 3. SPOTLIGHT: Volumetric God-Ray Beam & Floating Dust Motes
    _renderSpotlight(ctx, w, h, t, pal, am) {
      const srcX = w * 0.5;
      const srcY = -10;
      const targetX = this.mouse.sx * w;
      const targetY = h * 0.88;
      const spread = w * (0.28 + this.pulse * 0.12);

      // Volumetric beam cone gradient
      const g = ctx.createLinearGradient(srcX, 0, targetX, h);
      g.addColorStop(0, rgba(pal.hi, 0.34 * am));
      g.addColorStop(0.55, rgba(pal.mid, 0.16 * am));
      g.addColorStop(1, rgba(pal.mid, 0.01));

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(srcX - 18, srcY);
      ctx.lineTo(srcX + 18, srcY);
      ctx.lineTo(targetX + spread, h);
      ctx.lineTo(targetX - spread, h);
      ctx.closePath();
      ctx.fill();

      // Floor impact ellipse
      const fg = ctx.createRadialGradient(targetX, targetY, 2, targetX, targetY, spread * 0.85);
      fg.addColorStop(0, rgba(pal.hi, 0.35 * am));
      fg.addColorStop(1, rgba(pal.mid, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY, spread * 0.8, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Floating dust motes illuminated inside the beam
      this.motes.forEach((m, idx) => {
        const mx = ((m.x + t * m.vx) % 1 + 1) % 1 * w;
        const my = ((m.y + t * m.vy) % 1 + 1) % 1 * h;
        const beamCenterAtY = lerp(srcX, targetX, my / h);
        const beamHalfW = lerp(18, spread, my / h);
        const dist = Math.abs(mx - beamCenterAtY);
        const inside = dist < beamHalfW;

        ctx.fillStyle = inside
          ? rgba(pal.hi, (0.85 - (dist / beamHalfW) * 0.5) * am)
          : rgba(pal.mid, 0.18 * am);
        ctx.beginPath();
        ctx.arc(mx, my, m.r + (inside ? 0.5 : 0), 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 4. STARFIELD: Deep-Space Warp Parallax & Cursor Steering
    _renderStarfield(ctx, w, h, t, pal, am) {
      const cx = this.mouse.sx * w;
      const cy = this.mouse.sy * h;
      const warpSpeed = 0.38 + this.pulse * 1.4;

      this.stars.forEach((st) => {
        if (!this.paused) {
          st.z -= 0.006 * warpSpeed * this.speedMult;
          if (st.z <= 0.05) st.z = 1.0;
        }

        const k = 1 / st.z;
        const px = cx + (st.x - 0.5) * w * k * 0.55;
        const py = cy + (st.y - 0.5) * h * k * 0.55;

        const prevK = 1 / (st.z + 0.04 + this.pulse * 0.08);
        const tx = cx + (st.x - 0.5) * w * prevK * 0.55;
        const ty = cy + (st.y - 0.5) * h * prevK * 0.55;

        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) return;

        const alpha = Math.min(1, (1 - st.z) * 1.25) * am;
        ctx.strokeStyle = st.z < 0.45 ? rgba(pal.hi, alpha) : rgba(pal.mid, alpha * 0.75);
        ctx.lineWidth = st.size * (1.2 - st.z * 0.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
      });
      ctx.lineCap = 'butt';
    }

    // 5. TOPOGRAPHY: Procedural Iso-Contour Elevation Lines
    _renderTopography(ctx, w, h, t, pal, am) {
      const cx = this.mouse.sx * w;
      const cy = this.mouse.sy * h;
      const rings = 7;
      const maxR = Math.max(w, h) * 0.58;

      for (let i = 1; i <= rings; i++) {
        const frac = i / rings;
        const baseR = frac * maxR;
        const isInner = i <= 2;

        ctx.strokeStyle = isInner
          ? rgba(pal.hi, (0.85 - frac * 0.3) * am)
          : rgba(pal.mid, (0.65 - frac * 0.45) * am);
        ctx.lineWidth = isInner ? 1.5 : 1.1;
        ctx.beginPath();

        const segs = 48;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const ridge1 = Math.sin(a * 3 + t * 0.9 + i * 0.5) * 0.14;
          const ridge2 = Math.cos(a * 5 - t * 0.7 - i * 0.3) * 0.08;
          const rad = baseR * (1 + ridge1 + ridge2);
          const px = cx + Math.cos(a) * rad * 1.15;
          const py = cy + Math.sin(a) * rad * 0.72;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    // 6. VORTEX: Logarithmic Orbital Singularity & Accretion Filaments
    _renderVortex(ctx, w, h, t, pal, am) {
      const cx = this.mouse.sx * w;
      const cy = this.mouse.sy * h;
      const arms = 3;
      const maxR = Math.min(w, h) * 0.46;

      for (let a = 0; a < arms; a++) {
        const armOffset = (a / arms) * Math.PI * 2;
        ctx.strokeStyle = a === 0 ? rgba(pal.hi, 0.85 * am) : rgba(pal.mid, 0.5 * am);
        ctx.lineWidth = a === 0 ? 1.6 : 1.2;
        ctx.beginPath();

        for (let s = 0; s <= 36; s++) {
          const u = s / 36;
          const r = 6 + u * maxR;
          const theta = armOffset + u * Math.PI * 2.4 - t * 1.8;
          const px = cx + Math.cos(theta) * r * 1.2;
          const py = cy + Math.sin(theta) * r * 0.78;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Singularity event horizon core
      ctx.fillStyle = rgba(pal.hi, 0.95 * am);
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + this.pulse * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. MATRIX: Photonic Vertical Light-Drop Cascade
    _renderMatrix(ctx, w, h, t, pal, am) {
      this.rainCols.forEach((col, i) => {
        const x = col.x * w;
        const headY = ((col.y + t * col.speed) % 1.3 - 0.15) * h;
        const tailLen = col.len * h;
        const distCursor = Math.abs(col.x - this.mouse.sx);
        const boost = distCursor < 0.16 ? 1.35 : 1.0;

        const g = ctx.createLinearGradient(x, headY - tailLen, x, headY);
        g.addColorStop(0, rgba(pal.mid, 0));
        g.addColorStop(0.8, rgba(pal.mid, 0.45 * am * boost));
        g.addColorStop(1, rgba(pal.hi, 0.95 * am));

        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, headY - tailLen);
        ctx.lineTo(x, headY);
        ctx.stroke();

        // Glowing photon tip
        ctx.fillStyle = rgba(pal.hi, 0.98 * am);
        ctx.beginPath();
        ctx.arc(x, headY, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 8. CAUSTICS: Refractive Optical Wave Interference Mesh
    _renderCaustics(ctx, w, h, t, pal, am) {
      const cols = 10, rows = 5;
      const padX = w * 0.08, padY = h * 0.14;
      const sx = (w - padX * 2) / (cols - 1);
      const sy = (h - padY * 2) / (rows - 1);

      const pts = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          const bx = padX + c * sx;
          const by = padY + r * sy;
          const dx = bx - this.mouse.sx * w;
          const dy = by - this.mouse.sy * h;
          const dist = Math.hypot(dx, dy);
          const wave = Math.sin(dist * 0.06 - t * 2.8) * 6;
          row.push({
            x: bx + Math.cos(t * 1.6 + r * 0.8 + c * 0.5) * 5 + (dx / (dist + 20)) * wave,
            y: by + Math.sin(t * 1.9 + c * 0.7 + r * 0.6) * 5 + (dy / (dist + 20)) * wave
          });
        }
        pts.push(row);
      }

      // Draw refractive mesh cells
      ctx.strokeStyle = rgba(pal.mid, 0.35 * am);
      ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const p = pts[r][c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      for (let c = 0; c < cols; c++) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const p = pts[r][c];
          if (r === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Caustic focal nodes
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = pts[r][c];
          const hot = (r + c) % 3 === 0;
          ctx.fillStyle = hot ? rgba(pal.hi, 0.88 * am) : rgba(pal.mid, 0.45 * am);
          ctx.beginPath();
          ctx.arc(p.x, p.y, hot ? 2.0 : 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 9. NEBULA: Cosmic Dust Veil & Interactive Constellation Tethers
    _renderNebula(ctx, w, h, t, pal, am) {
      const cx = this.mouse.sx * w;
      const cy = this.mouse.sy * h;

      // Soft nebula cloud halo
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(w, h) * 0.48);
      g.addColorStop(0, rgba(pal.mid, 0.25 * am));
      g.addColorStop(0.6, rgba(pal.dim, 0.12 * am));
      g.addColorStop(1, rgba(pal.dim, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Constellation nodes & proximity tethers
      const subset = this.stars.slice(0, 22);
      const coords = subset.map((st, i) => ({
        x: ((st.x + Math.sin(t * 0.4 + st.phase) * 0.04) * w),
        y: ((st.y + Math.cos(t * 0.5 + st.phase) * 0.04) * h),
        size: st.size
      }));

      coords.forEach((a, i) => {
        const dMouse = Math.hypot(a.x - cx, a.y - cy);
        if (dMouse < 68) {
          ctx.strokeStyle = rgba(pal.hi, (1 - dMouse / 68) * 0.65 * am);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(a.x, a.y);
          ctx.stroke();
        }

        for (let j = i + 1; j < coords.length; j++) {
          const b = coords[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 46) {
            ctx.strokeStyle = rgba(pal.mid, (1 - d / 46) * 0.38 * am);
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = dMouse < 68 ? rgba(pal.hi, 0.96 * am) : rgba(pal.mid, 0.65 * am);
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function getSnippet({ state = 'aurora', theme = 'pearl', intensity = 'balanced', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);
    const pal = THEMES[theme] || THEMES.pearl;

    if (format === 'webcomponent') {
      return `<!-- 1. Include Aether once -->
<script src="./aether-core.js"><\/script>

<!-- 2. Full-bleed Hero Section ambient background -->
<section style="position:relative;overflow:hidden;min-height:420px;">
  <aether-core state="${cleanState}" theme="${theme}" intensity="${intensity}" width="100%" height="100%" style="position:absolute;inset:0;z-index:0;"></aether-core>
  <div style="position:relative;z-index:1;">
    <!-- Your Hero headline & CTA here -->
  </div>
</section>`;
    }

    if (format === 'react') {
      return `import './aether-core.js';

export function HeroWithAetherBackground() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#06070b] border border-white/10 p-12">
      <aether-core
        state="${cleanState}"
        theme="${theme}"
        intensity="${intensity}"
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, zIndex: 0 }}
      />
      <div className="relative z-10">
        <h1 className="text-3xl font-bold text-white">Deploy at Edge Speed</h1>
      </div>
    </section>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Aether "${cleanState}" interactive ambient background (theme: "${theme}", intensity: "${intensity}") to this project:
1. Copy \`aether-core.js\` into the project and import it on the client.
2. Place \`<aether-core state="${cleanState}" theme="${theme}" intensity="${intensity}" width="100%" height="100%" style="position:absolute;inset:0;z-index:0;"></aether-core>\` inside the hero container or feature card with \`position: relative; overflow: hidden\`.`;
    }

    // Standalone zero-dependency HTML5 Canvas ambient background snippet
    return `<canvas id="aether-${cleanState}" style="width:${width}px;height:${height}px;display:block;"></canvas>
<script>
(function(){
  const c = document.getElementById('aether-${cleanState}'), ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio||1, 2), W = ${width}, H = ${height};
  c.width = W*dpr; c.height = H*dpr;
  const hi = [${pal.hi}], mid = [${pal.mid}];
  const rgba = (rgb,a) => \`rgba(\${rgb[0]},\${rgb[1]},\${rgb[2]},\${Math.max(0,Math.min(1,a)).toFixed(3)})\`;
  let t0 = performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    const t = (now - t0)/1000;
    ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
    for(let r=0; r<4; r++){
      ctx.strokeStyle = r===1 ? rgba(hi, 0.8) : rgba(mid, 0.38); ctx.lineWidth = r===1 ? 1.8 : 1.2;
      ctx.beginPath();
      for(let s=0; s<=40; s++){
        const u = s/40, x = u*W, y = H*(0.3 + r*0.14) + Math.sin(u*Math.PI*2.2 + t*(1.2+r*0.2) + r)*14;
        s===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();
<\/script>`;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('aether-core')) {
    class AetherCoreElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'intensity', 'width', 'height', 'size', 'paused', 'speed'];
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
        this.instance = new AetherInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'aurora',
          intensity: this.getAttribute('intensity') || 'balanced',
          paused: this.getAttribute('paused') === 'true',
          speed: parseFloat(this.getAttribute('speed') || '1.0')
        });
      }
      attributeChangedCallback(name, oldVal, newVal) {
        if (!this.instance || oldVal === newVal) return;
        if (name === 'theme') this.instance.setTheme(newVal);
        if (name === 'state') this.instance.setState(newVal);
        if (name === 'intensity') this.instance.setIntensity(newVal);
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
      setIntensity(i) { this.setAttribute('intensity', i); }
      triggerPulse() { this.instance?.triggerPulse(); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define('aether-core', AetherCoreElement);
  }

  global.Aether = {
    Instance: AetherInstance,
    THEMES,
    getSnippet
  };
})(window);
