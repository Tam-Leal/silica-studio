/**
 * KINETIX | Interactive System & Architecture Simulations (<kinetix-core>)
 * Pure Vanilla JS Web Component | Zero Dependencies
 *
 * 9 Interactive Micro-Simulations for Bento Grids, Feature Cards & AI Dashboards:
 *   mesh | vector | stream | radar | shield | lattice | cascade | neural | sync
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
    routing: 'mesh',
    embeddings: 'vector',
    pipeline: 'stream',
    scanning: 'radar',
    security: 'shield',
    compute: 'lattice',
    workflow: 'cascade',
    inference: 'neural',
    consensus: 'sync'
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'mesh';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rotate3D(x, y, z, rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x2 = x * cy + z1 * sy;
    const z2 = -x * sy + z1 * cy;
    const cz = Math.cos(rz), sz = Math.sin(rz);
    return {
      x: x2 * cz - y1 * sz,
      y: x2 * sz + y1 * cz,
      z: z2
    };
  }

  class KinetixInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.paused = Boolean(options.paused);
      this.speedMult = options.speed || 1.0;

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
      // 1. Mesh nodes & edges
      this.meshNodes = [
        { bx: 0.16, by: 0.24 }, { bx: 0.36, by: 0.17 }, { bx: 0.64, by: 0.18 }, { bx: 0.84, by: 0.26 },
        { bx: 0.24, by: 0.50 }, { bx: 0.50, by: 0.48 }, { bx: 0.76, by: 0.52 },
        { bx: 0.18, by: 0.78 }, { bx: 0.44, by: 0.80 }, { bx: 0.68, by: 0.82 }, { bx: 0.86, by: 0.75 }
      ].map((n, i) => ({ ...n, x: n.bx, y: n.by, vx: 0, vy: 0, phase: i * 0.9 }));

      this.meshEdges = [
        [0, 1], [1, 2], [2, 3],
        [0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6],
        [4, 5], [5, 6],
        [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10],
        [7, 8], [8, 9], [9, 10]
      ];

      this.meshPackets = this.meshEdges.map((e, i) => ({
        edgeIdx: i,
        t: (i * 0.19) % 1,
        speed: 0.45 + (i % 4) * 0.14,
        dir: i % 2 === 0 ? 1 : -1
      }));

      // 2. Vector 3D points (3 semantic clusters)
      this.vectorPoints = [];
      const centers = [
        { x: -0.45, y: -0.28, z: -0.25 },
        { x: 0.48,  y: -0.18, z: 0.30  },
        { x: -0.05, y: 0.48,  z: -0.10 }
      ];
      for (let i = 0; i < 36; i++) {
        const c = centers[i % 3];
        const a1 = i * 2.39996;
        const a2 = i * 1.17;
        const r = 0.16 + (i % 5) * 0.055;
        this.vectorPoints.push({
          cluster: i % 3,
          x: c.x + Math.cos(a1) * Math.cos(a2) * r,
          y: c.y + Math.sin(a2) * r,
          z: c.z + Math.sin(a1) * Math.cos(a2) * r,
          idx: i
        });
      }

      // 3. Radar targets
      this.radarBlips = [
        { r: 0.32, a: 0.65, label: '01' },
        { r: 0.56, a: 1.85, label: '02' },
        { r: 0.74, a: 2.95, label: '03' },
        { r: 0.44, a: 4.10, label: '04' },
        { r: 0.68, a: 5.35, label: '05' },
        { r: 0.25, a: 3.55, label: '06' }
      ];

      // 4. Shield particles
      this.shieldThreats = Array.from({ length: 12 }, (_, i) => ({
        angle: (i / 12) * Math.PI * 2,
        offset: (i * 0.29) % 1,
        speed: 0.38 + (i % 3) * 0.12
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
      this._onClick = () => {
        this.triggerPulse();
      };

      this.canvas.addEventListener('pointermove', this._onMove);
      this.canvas.addEventListener('pointerleave', this._onLeave);
      this.canvas.addEventListener('click', this._onClick);
    }

    triggerPulse() {
      this.pulse = 1.0;
    }

    setTheme(t) {
      if (THEMES[t]) this.theme = t;
    }

    setState(s) {
      this.state = normalizeState(s);
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this.canvas.removeEventListener('pointermove', this._onMove);
      this.canvas.removeEventListener('pointerleave', this._onLeave);
      this.canvas.removeEventListener('click', this._onClick);
    }

    _loop(now) {
      this._raf = requestAnimationFrame(this._loop);
      if (this.canvas.offsetParent === null) {
        this.lastTs = now;
        return;
      }
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;

      if (!this.paused) {
        this.rawTime += dt * this.speedMult;
      }
      if (this.pulse > 0) {
        this.pulse = Math.max(0, this.pulse - dt * 2.2);
      }

      const rect = this.canvas.getBoundingClientRect();
      const cssW = rect.width || this.canvas.width || 240;
      const cssH = rect.height || this.canvas.height || 132;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);

      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      const pal = THEMES[this.theme] || THEMES.pearl;
      const compact = Math.min(cssW, cssH) <= 28;
      const t = this.rawTime;

      if (compact) {
        this._renderCompact(ctx, cssW, cssH, t, pal);
      } else {
        switch (this.state) {
          case 'mesh':    this._renderMesh(ctx, cssW, cssH, t, pal); break;
          case 'vector':  this._renderVector(ctx, cssW, cssH, t, pal); break;
          case 'stream':  this._renderStream(ctx, cssW, cssH, t, pal); break;
          case 'radar':   this._renderRadar(ctx, cssW, cssH, t, pal); break;
          case 'shield':  this._renderShield(ctx, cssW, cssH, t, pal); break;
          case 'lattice': this._renderLattice(ctx, cssW, cssH, t, pal); break;
          case 'cascade': this._renderCascade(ctx, cssW, cssH, t, pal); break;
          case 'neural':  this._renderNeural(ctx, cssW, cssH, t, pal); break;
          case 'sync':    this._renderSync(ctx, cssW, cssH, t, pal); break;
          default:        this._renderMesh(ctx, cssW, cssH, t, pal); break;
        }
      }

      ctx.restore();
    }

    // Compact <= 28px mode for inline status badges
    _renderCompact(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.36;
      if (this.state === 'mesh' || this.state === 'neural') {
        const pts = [
          { x: cx - r * 0.75, y: cy - r * 0.45 },
          { x: cx + r * 0.75, y: cy - r * 0.45 },
          { x: cx, y: cy + r * 0.75 },
          { x: cx, y: cy - r * 0.1 }
        ];
        ctx.strokeStyle = rgba(pal.mid, 0.45);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[3].x, pts[3].y);
        ctx.lineTo(pts[1].x, pts[1].y); ctx.moveTo(pts[3].x, pts[3].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.stroke();
        const active = Math.floor(t * 3) % 4;
        pts.forEach((p, i) => {
          ctx.fillStyle = i === active ? rgba(pal.hi, 1) : rgba(pal.mid, 0.75);
          ctx.beginPath();
          ctx.arc(p.x, p.y, i === active ? 2.1 : 1.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (this.state === 'radar' || this.state === 'shield') {
        ctx.strokeStyle = rgba(pal.mid, 0.4);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        const ang = t * 2.8;
        ctx.strokeStyle = rgba(pal.hi, 0.95);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
        ctx.stroke();
        ctx.fillStyle = rgba(pal.hi, 1);
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.state === 'stream' || this.state === 'cascade') {
        for (let i = -1; i <= 1; i++) {
          const y = cy + i * (r * 0.62);
          ctx.strokeStyle = rgba(pal.mid, 0.35);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx - r, y);
          ctx.lineTo(cx + r, y);
          ctx.stroke();
          const px = cx - r + ((t * 1.4 + (i + 1) * 0.33) % 1) * (r * 2);
          ctx.fillStyle = rgba(pal.hi, 0.95);
          ctx.beginPath();
          ctx.arc(px, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (let gy = -1; gy <= 1; gy++) {
          for (let gx = -1; gx <= 1; gx++) {
            const wave = 0.5 + 0.5 * Math.sin(t * 3.5 - (gx + gy) * 1.1);
            ctx.fillStyle = wave > 0.7 ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.35 + wave * 0.45);
            ctx.beginPath();
            ctx.arc(cx + gx * r * 0.64, cy + gy * r * 0.64, 1.35 + wave * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 1. MESH: Edge Packet Routing Topology
    _renderMesh(ctx, w, h, t, pal) {
      // Update node positions with gentle drift + mouse repulsion
      this.meshNodes.forEach((n, i) => {
        const ox = Math.sin(t * 1.2 + n.phase) * 0.018;
        const oy = Math.cos(t * 1.0 + n.phase * 1.3) * 0.024;
        let tx = n.bx + ox;
        let ty = n.by + oy;

        if (this.mouse.active) {
          const dx = tx - this.mouse.x;
          const dy = ty - this.mouse.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < 0.28) {
            const push = (1 - dist / 0.28) * 0.065;
            tx += (dx / dist) * push;
            ty += (dy / dist) * push;
          }
        }

        n.x = lerp(n.x, tx, 0.15);
        n.y = lerp(n.y, ty, 0.15);
      });

      // Draw edges
      ctx.lineWidth = 1;
      this.meshEdges.forEach(([i, j]) => {
        const a = this.meshNodes[i], b = this.meshNodes[j];
        ctx.strokeStyle = rgba(pal.mid, 0.18);
        ctx.beginPath();
        ctx.moveTo(a.x * w, a.y * h);
        ctx.lineTo(b.x * w, b.y * h);
        ctx.stroke();
      });

      // Draw traveling data packets along edges
      this.meshPackets.forEach((pkt) => {
        const [i, j] = this.meshEdges[pkt.edgeIdx];
        const a = pkt.dir > 0 ? this.meshNodes[i] : this.meshNodes[j];
        const b = pkt.dir > 0 ? this.meshNodes[j] : this.meshNodes[i];
        const prog = (pkt.t + t * pkt.speed) % 1;

        const px = lerp(a.x, b.x, prog) * w;
        const py = lerp(a.y, b.y, prog) * h;
        const tx = lerp(a.x, b.x, Math.max(0, prog - 0.16)) * w;
        const ty = lerp(a.y, b.y, Math.max(0, prog - 0.16)) * h;

        const grad = ctx.createLinearGradient(tx, ty, px, py);
        grad.addColorStop(0, rgba(pal.mid, 0));
        grad.addColorStop(1, rgba(pal.hi, 0.9));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = rgba(pal.hi, 0.95);
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw nodes
      this.meshNodes.forEach((n, idx) => {
        const nx = n.x * w, ny = n.y * h;
        const isHub = idx === 5 || idx === 1 || idx === 6;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + n.phase);

        if (isHub) {
          ctx.strokeStyle = rgba(pal.mid, 0.25 + pulse * 0.25);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(nx, ny, 7 + pulse * 2.5 + this.pulse * 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isHub ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.85);
        ctx.beginPath();
        ctx.arc(nx, ny, isHub ? 3.4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 2. VECTOR: 3D Semantic Embedding Space & K-NN Search Beam
    _renderVector(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const scale = Math.min(w, h) * 0.44;
      const fov = 2.4;

      const rx = 0.35 + (this.mouse.active ? this.mouse.ny * 0.45 : Math.sin(t * 0.4) * 0.15);
      const ry = t * 0.42 + (this.mouse.active ? this.mouse.nx * 0.65 : 0);

      // Animated query probe moving between clusters
      const qx = Math.sin(t * 0.85) * 0.35 + (this.mouse.active ? this.mouse.nx * 0.25 : 0);
      const qy = Math.cos(t * 0.65) * 0.28 + (this.mouse.active ? this.mouse.ny * 0.25 : 0);
      const qz = Math.sin(t * 0.55) * 0.25;
      const qRot = rotate3D(qx, qy, qz, rx, ry, 0);
      const qSc = fov / (fov - qRot.z);
      const qSx = cx + qRot.x * scale * qSc;
      const qSy = cy + qRot.y * scale * qSc;

      // Subtle 3D bounding axis crosshairs
      ctx.strokeStyle = rgba(pal.mid, 0.12);
      ctx.lineWidth = 1;
      [[-0.85, 0, 0, 0.85, 0, 0], [0, -0.65, 0, 0, 0.65, 0], [0, 0, -0.85, 0, 0, 0.85]].forEach(([x0, y0, z0, x1, y1, z1]) => {
        const p0 = rotate3D(x0, y0, z0, rx, ry, 0);
        const p1 = rotate3D(x1, y1, z1, rx, ry, 0);
        const s0 = fov / (fov - p0.z), s1 = fov / (fov - p1.z);
        ctx.beginPath();
        ctx.moveTo(cx + p0.x * scale * s0, cy + p0.y * scale * s0);
        ctx.lineTo(cx + p1.x * scale * s1, cy + p1.y * scale * s1);
        ctx.stroke();
      });

      const projected = this.vectorPoints.map((p) => {
        const r = rotate3D(p.x, p.y, p.z, rx, ry, 0);
        const sc = fov / (fov - r.z);
        const distToQuery = Math.hypot(p.x - qx, p.y - qy, p.z - qz);
        return {
          ...p,
          sx: cx + r.x * scale * sc,
          sy: cy + r.y * scale * sc,
          z: r.z,
          sc,
          distToQuery
        };
      });

      // Find top 5 nearest neighbors to the query probe
      const nearest = [...projected].sort((a, b) => a.distToQuery - b.distToQuery).slice(0, 5);
      const nearestSet = new Set(nearest.map((n) => n.idx));

      // Draw K-NN similarity beams
      nearest.forEach((n, rank) => {
        const alpha = 0.75 - rank * 0.11;
        ctx.strokeStyle = rgba(pal.hi, alpha);
        ctx.lineWidth = rank === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(qSx, qSy);
        ctx.lineTo(n.sx, n.sy);
        ctx.stroke();
      });

      // Sort back-to-front and draw embedding points
      projected.sort((a, b) => a.z - b.z).forEach((p) => {
        const isHit = nearestSet.has(p.idx);
        const depthAlpha = Math.max(0.18, Math.min(1, (p.z + 1.1) / 2.0));
        const rad = (isHit ? 3.2 : 2.1) * p.sc * 0.85;

        if (isHit) {
          ctx.fillStyle = rgba(pal.hi, 0.22);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, rad * 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = isHit ? rgba(pal.hi, 0.98) : rgba(pal.mid, depthAlpha * 0.78);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw active query probe reticle
      ctx.strokeStyle = rgba(pal.hi, 0.9);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(qSx, qSy, 6 + Math.sin(t * 5) * 1.5 + this.pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(qSx, qSy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. STREAM: Parallel Token & Context Pipeline Lanes
    _renderStream(ctx, w, h, t, pal) {
      const lanes = 5;
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const padY = h * 0.20;
      const stepY = (h - padY * 2) / (lanes - 1);
      const gateX = this.mouse.active ? lerp(padX + usableW * 0.2, padX + usableW * 0.8, this.mouse.x) : w * 0.52;

      // Vertical synchronization gate
      const gateGrad = ctx.createLinearGradient(gateX, padY - 12, gateX, h - padY + 12);
      gateGrad.addColorStop(0, rgba(pal.mid, 0));
      gateGrad.addColorStop(0.5, rgba(pal.hi, 0.45));
      gateGrad.addColorStop(1, rgba(pal.mid, 0));
      ctx.strokeStyle = gateGrad;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gateX, padY - 12);
      ctx.lineTo(gateX, h - padY + 12);
      ctx.stroke();

      for (let l = 0; l < lanes; l++) {
        const y = padY + l * stepY;

        // Base track
        ctx.strokeStyle = rgba(pal.mid, 0.16);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(w - padX, y);
        ctx.stroke();

        // Flowing token blocks per lane
        const speed = 0.28 + (l % 3) * 0.09;
        const count = 4;
        for (let k = 0; k < count; k++) {
          const prog = ((k / count) + t * speed + l * 0.13) % 1;
          const x = padX + prog * usableW;
          const tokenW = 12 + ((l + k) % 3) * 7;
          const distGate = Math.abs(x - gateX);
          const boost = Math.exp(-Math.pow(distGate / 26, 2));

          const xClamped = Math.max(padX, Math.min(w - padX - tokenW, x - tokenW / 2));
          ctx.fillStyle = boost > 0.35 ? rgba(pal.hi, 0.65 + boost * 0.35) : rgba(pal.mid, 0.35 + prog * 0.35);

          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(xClamped, y - 2.5 - boost * 1.2, tokenW, 5 + boost * 2.4, 2.5);
          } else {
            ctx.rect(xClamped, y - 2.5, tokenW, 5);
          }
          ctx.fill();
        }
      }
    }

    // 4. RADAR: Anomaly & Telemetry Perimeter Sweep
    _renderRadar(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const maxR = Math.min(w, h) * 0.42;

      // Concentric range rings
      [0.35, 0.68, 1.0].forEach((f, idx) => {
        ctx.strokeStyle = rgba(pal.mid, idx === 2 ? 0.26 : 0.14);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * f, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Crosshairs
      ctx.strokeStyle = rgba(pal.mid, 0.12);
      ctx.beginPath();
      ctx.moveTo(cx - maxR * 1.1, cy); ctx.lineTo(cx + maxR * 1.1, cy);
      ctx.moveTo(cx, cy - maxR * 1.1); ctx.lineTo(cx, cy + maxR * 1.1);
      ctx.stroke();

      // Sweep angle (follows mouse on hover, otherwise continuous)
      const sweep = this.mouse.active
        ? Math.atan2(this.mouse.y * h - cy, this.mouse.x * w - cx)
        : (t * 1.85) % (Math.PI * 2);
      const normSweep = ((sweep % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

      // Trailing sector glow
      const slices = 18;
      const trailArc = 1.15;
      for (let s = 0; s < slices; s++) {
        const a0 = normSweep - (s / slices) * trailArc;
        const a1 = normSweep - ((s + 1) / slices) * trailArc;
        const alpha = (1 - s / slices) * 0.22;
        ctx.fillStyle = rgba(pal.mid, alpha);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, a1, a0);
        ctx.closePath();
        ctx.fill();
      }

      // Leading laser beam
      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(normSweep) * maxR, cy + Math.sin(normSweep) * maxR);
      ctx.stroke();

      // Blips
      this.radarBlips.forEach((b) => {
        let diff = normSweep - b.a;
        if (diff < 0) diff += Math.PI * 2;
        const hit = Math.exp(-diff * 1.35);
        const bx = cx + Math.cos(b.a) * (maxR * b.r);
        const by = cy + Math.sin(b.a) * (maxR * b.r);

        if (hit > 0.25) {
          ctx.strokeStyle = rgba(pal.hi, hit * 0.65);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(bx, by, 3 + (1 - hit) * 8, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = hit > 0.4 ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.25 + hit * 0.65);
        ctx.beginPath();
        ctx.arc(bx, by, 2.3 + hit * 1.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Center core
      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. SHIELD: Zero-Trust Cryptographic Perimeter & Deflection
    _renderShield(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const baseR = Math.min(w, h) * 0.30;

      // Protected inner core
      const corePulse = 0.5 + 0.5 * Math.sin(t * 2.8);
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, baseR * 0.72);
      grad.addColorStop(0, rgba(pal.hi, 0.45 + corePulse * 0.2));
      grad.addColorStop(0.5, rgba(pal.mid, 0.16));
      grad.addColorStop(1, rgba(pal.mid, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(pal.hi, 0.95);
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Rotating segmented barrier rings
      [
        { r: baseR * 0.85, segs: 3, gap: 0.42, speed: 0.85, width: 1.5 },
        { r: baseR * 1.08, segs: 4, gap: 0.35, speed: -0.65, width: 1.8 },
        { r: baseR * 1.30, segs: 6, gap: 0.45, speed: 0.45, width: 1.1 }
      ].forEach((ring, idx) => {
        const step = (Math.PI * 2) / ring.segs;
        ctx.lineWidth = ring.width;
        for (let s = 0; s < ring.segs; s++) {
          const start = s * step + t * ring.speed;
          const end = start + step * (1 - ring.gap);
          ctx.strokeStyle = idx === 1 ? rgba(pal.hi, 0.78) : rgba(pal.mid, 0.45);
          ctx.beginPath();
          ctx.arc(cx, cy, ring.r + this.pulse * 4, start, end);
          ctx.stroke();
        }
      });

      // Incoming probes deflected at outer shield boundary
      const shieldWall = baseR * 1.12;
      this.shieldThreats.forEach((th) => {
        const cycle = (th.offset + t * th.speed) % 1;
        const maxDist = Math.min(w, h) * 0.56;
        // Approach from maxDist to shieldWall, then bounce/dissolve
        let dist, alpha;
        if (cycle < 0.72) {
          const p = cycle / 0.72;
          dist = lerp(maxDist, shieldWall, p);
          alpha = p;
        } else {
          const p = (cycle - 0.72) / 0.28;
          dist = lerp(shieldWall, shieldWall + 14, p);
          alpha = 1 - p;

          // Impact arc flash at shield wall
          if (p < 0.45) {
            ctx.strokeStyle = rgba(pal.hi, (1 - p / 0.45) * 0.85);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, shieldWall, th.angle - 0.22, th.angle + 0.22);
            ctx.stroke();
          }
        }

        const px = cx + Math.cos(th.angle) * dist;
        const py = cy + Math.sin(th.angle) * dist;
        ctx.fillStyle = cycle >= 0.70 ? rgba(pal.hi, alpha) : rgba(pal.mid, alpha * 0.85);
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 6. LATTICE: Elastic Compute & Memory Matrix
    _renderLattice(ctx, w, h, t, pal) {
      const cols = 13, rows = 7;
      const padX = w * 0.10, padY = h * 0.16;
      const stepX = (w - padX * 2) / (cols - 1);
      const stepY = (h - padY * 2) / (rows - 1);

      // Moving allocation wave center
      const focusX = this.mouse.active ? this.mouse.x * w : w * (0.5 + 0.34 * Math.cos(t * 1.1));
      const focusY = this.mouse.active ? this.mouse.y * h : h * (0.5 + 0.28 * Math.sin(t * 1.4));

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const bx = padX + c * stepX;
          const by = padY + r * stepY;

          const dx = bx - focusX;
          const dy = by - focusY;
          const dist = Math.hypot(dx, dy);

          // Harmonic ripple
          const wave = 0.5 + 0.5 * Math.sin(dist * 0.085 - t * 3.8);
          const proximity = Math.exp(-Math.pow(dist / (Math.min(w, h) * 0.36), 2));
          const energy = Math.min(1, wave * 0.45 + proximity * 0.75);

          // Subtle magnetic displacement towards/away from focus
          const shift = proximity * 3.5;
          const ang = Math.atan2(dy, dx);
          const x = bx + Math.cos(ang) * shift;
          const y = by + Math.sin(ang) * shift;

          const radius = 1.4 + energy * 2.2;
          ctx.fillStyle = energy > 0.68
            ? rgba(pal.hi, 0.85 + energy * 0.15)
            : rgba(pal.mid, 0.20 + energy * 0.65);

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 7. CASCADE: Multi-Agent DAG Execution & Branching
    _renderCascade(ctx, w, h, t, pal) {
      const stages = [
        [{ x: 0.13, y: 0.50 }],
        [{ x: 0.37, y: 0.25 }, { x: 0.37, y: 0.50 }, { x: 0.37, y: 0.75 }],
        [{ x: 0.63, y: 0.25 }, { x: 0.63, y: 0.50 }, { x: 0.63, y: 0.75 }],
        [{ x: 0.87, y: 0.50 }]
      ];

      const edges = [
        [stages[0][0], stages[1][0], 0],
        [stages[0][0], stages[1][1], 0],
        [stages[0][0], stages[1][2], 0],
        [stages[1][0], stages[2][0], 1],
        [stages[1][1], stages[2][1], 1],
        [stages[1][2], stages[2][2], 1],
        [stages[1][1], stages[2][0], 1],
        [stages[1][1], stages[2][2], 1],
        [stages[2][0], stages[3][0], 2],
        [stages[2][1], stages[3][0], 2],
        [stages[2][2], stages[3][0], 2]
      ];

      const cycle = (t * 0.75) % 3.4;

      // Draw Bezier DAG connections & cascading pulses
      edges.forEach(([a, b, tier], idx) => {
        const ax = a.x * w, ay = a.y * h;
        const bx = b.x * w, by = b.y * h;
        const cpx1 = lerp(ax, bx, 0.5);
        const cpx2 = lerp(ax, bx, 0.5);

        ctx.strokeStyle = rgba(pal.mid, 0.22);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.bezierCurveTo(cpx1, ay, cpx2, by, bx, by);
        ctx.stroke();

        // Pulse traveling across current tier
        const tierProgress = cycle - tier * 0.85;
        if (tierProgress >= 0 && tierProgress <= 1) {
          const u = tierProgress;
          const inv = 1 - u;
          // Cubic bezier point
          const px = inv * inv * inv * ax + 3 * inv * inv * u * cpx1 + 3 * inv * u * u * cpx2 + u * u * u * bx;
          const py = inv * inv * inv * ay + 3 * inv * inv * u * ay   + 3 * inv * u * u * by   + u * u * u * by;

          ctx.fillStyle = rgba(pal.hi, 0.95);
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Draw DAG nodes
      stages.forEach((col, tierIdx) => {
        const hit = Math.exp(-Math.pow((cycle - tierIdx * 0.85) / 0.35, 2));
        col.forEach((n) => {
          const nx = n.x * w, ny = n.y * h;

          ctx.fillStyle = '#090b11';
          ctx.beginPath();
          ctx.arc(nx, ny, 6.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = hit > 0.25 ? rgba(pal.hi, 0.6 + hit * 0.4) : rgba(pal.mid, 0.45);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(nx, ny, 6.5 + hit * 2.2, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = hit > 0.25 ? rgba(pal.hi, 1) : rgba(pal.mid, 0.75);
          ctx.beginPath();
          ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    }

    // 8. NEURAL: Synaptic Layer Activation & Attention Weights
    _renderNeural(ctx, w, h, t, pal) {
      const layerSizes = [4, 6, 6, 3];
      const padX = w * 0.14, padY = h * 0.16;
      const stepX = (w - padX * 2) / (layerSizes.length - 1);

      const layers = layerSizes.map((count, lIdx) => {
        const x = padX + lIdx * stepX;
        return Array.from({ length: count }, (_, nIdx) => {
          const frac = count === 1 ? 0.5 : nIdx / (count - 1);
          const y = padY + frac * (h - padY * 2);
          const act = 0.5 + 0.5 * Math.sin(t * 2.8 - lIdx * 1.2 + nIdx * 1.5);
          return { x, y, act };
        });
      });

      // Synaptic weights between consecutive layers
      for (let l = 0; l < layers.length - 1; l++) {
        const src = layers[l], dst = layers[l + 1];
        src.forEach((a, i) => {
          dst.forEach((b, j) => {
            const weight = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7 - j * 1.3 + l);
            if (weight < 0.25) return;
            const highlight = weight > 0.82;
            ctx.strokeStyle = highlight
              ? rgba(pal.hi, (weight - 0.5) * 1.1)
              : rgba(pal.mid, weight * 0.24);
            ctx.lineWidth = highlight ? 1.3 : 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          });
        });
      }

      // Neurons
      layers.forEach((col) => {
        col.forEach((n) => {
          const hot = n.act > 0.72;
          if (hot) {
            ctx.fillStyle = rgba(pal.hi, 0.18);
            ctx.beginPath();
            ctx.arc(n.x, n.y, 7.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = hot ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.45 + n.act * 0.45);
          ctx.beginPath();
          ctx.arc(n.x, n.y, hot ? 3.5 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    }

    // 9. SYNC: Phase-Locked Harmonic Consensus Waves
    _renderSync(ctx, w, h, t, pal) {
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const amp = h * 0.26;

      // Convergence factor oscillates smoothly or locks when hovered
      const lock = this.mouse.active ? 0.92 : (0.5 + 0.42 * Math.sin(t * 0.85));

      const ribbons = [
        { freq: 2.2, speed: 2.4, phaseOff: 0,    alpha: 0.95, width: 1.8, hi: true  },
        { freq: 2.2, speed: 2.4, phaseOff: 1.25, alpha: 0.55, width: 1.3, hi: false },
        { freq: 2.2, speed: 2.4, phaseOff: 2.50, alpha: 0.35, width: 1.1, hi: false }
      ];

      // Horizontal reference baseline
      ctx.strokeStyle = rgba(pal.mid, 0.14);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, cy);
      ctx.lineTo(w - padX, cy);
      ctx.stroke();

      const samples = 48;
      ribbons.forEach((rb) => {
        ctx.strokeStyle = rb.hi ? rgba(pal.hi, rb.alpha) : rgba(pal.mid, rb.alpha);
        ctx.lineWidth = rb.width;
        ctx.beginPath();

        for (let s = 0; s <= samples; s++) {
          const u = s / samples;
          const x = padX + u * usableW;
          const envelope = Math.sin(u * Math.PI);
          const phase = u * Math.PI * 2 * rb.freq - t * rb.speed + rb.phaseOff * (1 - lock);
          const y = cy + Math.sin(phase) * amp * envelope;

          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Harmonic node markers along the primary wave
      const markers = 7;
      for (let m = 1; m < markers; m++) {
        const u = m / markers;
        const x = padX + u * usableW;
        const envelope = Math.sin(u * Math.PI);
        const phase = u * Math.PI * 2 * 2.2 - t * 2.4;
        const y = cy + Math.sin(phase) * amp * envelope;

        ctx.strokeStyle = rgba(pal.mid, 0.25);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = rgba(pal.hi, 0.95);
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function getSnippet({ state = 'mesh', theme = 'pearl', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);
    const pal = THEMES[theme] || THEMES.pearl;

    if (format === 'webcomponent') {
      return `<!-- 1. Include Kinetix once -->
<script src="./kinetix-core.js"><\/script>

<!-- 2. Drop inside any Bento card or dashboard header -->
<kinetix-core state="${cleanState}" theme="${theme}" width="${width}" height="${height}"></kinetix-core>

<!-- Compact inline badge (20px) -->
<kinetix-core state="${cleanState}" theme="${theme}" width="20" height="20"></kinetix-core>`;
    }

    if (format === 'react') {
      return `import { useEffect } from 'react';
import './kinetix-core.js';

export function SystemCardVisual() {
  return (
    <div className="rounded-2xl bg-[#090b11] border border-white/10 p-4">
      <kinetix-core
        state="${cleanState}"
        theme="${theme}"
        width="${width}"
        height="${height}"
      />
    </div>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Kinetix "${cleanState}" system micro-simulation (theme: "${theme}") to this project:
1. Copy \`kinetix-core.js\` into the project and import it on the client.
2. Render \`<kinetix-core state="${cleanState}" theme="${theme}" width="${width}" height="${height}"></kinetix-core>\` inside the feature card or telemetry panel.
3. For inline status pills, use \`<kinetix-core state="${cleanState}" theme="${theme}" width="20" height="20"></kinetix-core>\`.`;
    }

    // Standalone zero-dependency HTML5 Canvas snippet
    return `<canvas id="kinetix-${cleanState}" style="width:${width}px;height:${height}px;display:block;"></canvas>
<script>
(function(){
  const c = document.getElementById('kinetix-${cleanState}'), ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio||1, 2), W = ${width}, H = ${height};
  c.width = W*dpr; c.height = H*dpr;
  const hi = [${pal.hi}], mid = [${pal.mid}];
  const rgba = (rgb,a) => \`rgba(\${rgb[0]},\${rgb[1]},\${rgb[2]},\${Math.max(0,Math.min(1,a)).toFixed(3)})\`;
  let t0 = performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    const t = (now - t0)/1000;
    ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
    const cols = 11, rows = 6, px = W*0.1, py = H*0.16;
    const sx = (W - px*2)/(cols - 1), sy = (H - py*2)/(rows - 1);
    const fx = W*(0.5 + 0.32*Math.cos(t*1.2)), fy = H*(0.5 + 0.26*Math.sin(t*1.5));
    for(let r=0; r<rows; r++){
      for(let k=0; k<cols; k++){
        const x = px + k*sx, y = py + r*sy, d = Math.hypot(x-fx, y-fy);
        const e = Math.min(1, (0.5+0.5*Math.sin(d*0.08 - t*3.6))*0.45 + Math.exp(-Math.pow(d/(H*0.42),2))*0.75);
        ctx.fillStyle = e > 0.68 ? rgba(hi, 0.95) : rgba(mid, 0.22 + e*0.65);
        ctx.beginPath(); ctx.arc(x, y, 1.4 + e*2.1, 0, Math.PI*2); ctx.fill();
      }
    }
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();
<\/script>`;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('kinetix-core')) {
    class KinetixCoreElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'width', 'height', 'size', 'paused', 'speed'];
      }
      connectedCallback() {
        if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
        const size = this.getAttribute('size');
        const w = this.getAttribute('width') || size || '240';
        const h = this.getAttribute('height') || size || '128';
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
        this.instance = new KinetixInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'mesh',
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
      pause() { this.setAttribute('paused', 'true'); }
      play() { this.setAttribute('paused', 'false'); }
      triggerPulse() { this.instance?.triggerPulse(); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define('kinetix-core', KinetixCoreElement);
  }

  global.Kinetix = {
    Instance: KinetixInstance,
    THEMES,
    getSnippet,
    mount: (selectorOrEl, opts) => {
      const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      return new KinetixInstance(el, opts);
    }
  };
})(window);
