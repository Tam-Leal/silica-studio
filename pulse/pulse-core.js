/**
 * PULSE | Real-Time Telemetry Micro-Charts, Sparklines & Status Monitors (<pulse-core>)
 * Pure Vanilla JS Web Component | Zero Dependencies
 *
 * 9 Interactive Live Telemetry Visualizers for Status Pages, API Dashboards & AI Monitors:
 *   sparkline | heartbeat | uptime | gauge | heatmap | band | scatter | ring | histogram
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
    area: 'sparkline',
    line: 'sparkline',
    ecg: 'heartbeat',
    health: 'heartbeat',
    sla: 'uptime',
    status: 'uptime',
    meter: 'gauge',
    speed: 'gauge',
    matrix: 'heatmap',
    latency: 'heatmap',
    io: 'band',
    network: 'band',
    outliers: 'scatter',
    quota: 'ring',
    cores: 'ring',
    distribution: 'histogram'
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'sparkline';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class PulseInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.load = options.load || 'nominal'; // 'nominal' | 'surge' | 'anomaly'
      this.paused = Boolean(options.paused);
      this.speedMult = options.speed || 1.0;

      this.rawTime = 0;
      this.lastTs = performance.now();
      this.mouse = { x: 0.5, y: 0.5, nx: 0, ny: 0, active: false };
      this.spike = 0;

      this._initData();
      this._bindEvents();
      this._loop = this._loop.bind(this);
      this._raf = requestAnimationFrame(this._loop);
    }

    _initData() {
      // Rolling sparkline buffer (36 points)
      this.len = 36;
      this.seriesA = Array.from({ length: this.len }, (_, i) => 0.35 + 0.2 * Math.sin(i * 0.35));
      this.seriesB = Array.from({ length: this.len }, (_, i) => 0.28 + 0.18 * Math.cos(i * 0.28));
      this.sampleAccum = 0;
      this.gaugeVal = 0.52;

      // Heatmap columns (14 cols x 5 rows)
      this.hmCols = 14;
      this.hmRows = 5;
      this.heatmap = Array.from({ length: this.hmCols }, (_, c) =>
        Array.from({ length: this.hmRows }, (__, r) => {
          return Math.exp(-Math.pow((r - 1.5) / 1.4, 2)) * (0.5 + 0.4 * Math.sin(c * 0.6));
        })
      );

      // Scatter points
      this.scatterPts = Array.from({ length: 28 }, (_, i) => ({
        x: (i / 28),
        y: 0.25 + ((i * 19) % 23) / 23 * 0.45,
        anomaly: i % 9 === 0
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
        this.injectSpike();
      };

      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);
      this.canvas.addEventListener('mousedown', this._onDown);
    }

    injectSpike() {
      this.spike = 1.0;
      this.seriesA[this.seriesA.length - 1] = 0.96;
      this.seriesB[this.seriesB.length - 1] = 0.88;
    }

    pushValue(val) {
      const clamped = Math.max(0.05, Math.min(0.98, Number(val) || 0.5));
      this.seriesA.shift();
      this.seriesA.push(clamped);
      this.gaugeVal = lerp(this.gaugeVal, clamped, 0.4);
    }

    setTheme(theme) {
      if (THEMES[theme]) this.theme = theme;
    }

    setState(state) {
      this.state = normalizeState(state);
    }

    setLoad(load) {
      this.load = load || 'nominal';
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
      this.canvas.removeEventListener('mousedown', this._onDown);
    }

    _updateTelemetry(dt, t) {
      const baseLevel = this.load === 'surge' ? 0.72 : this.load === 'anomaly' ? 0.48 : 0.42;
      const variance = this.load === 'anomaly' ? 0.38 : this.load === 'surge' ? 0.22 : 0.16;

      this.sampleAccum += dt;
      if (this.sampleAccum >= 0.065) {
        this.sampleAccum = 0;

        const waveA = Math.sin(t * 2.8) * 0.5 + Math.cos(t * 6.3) * 0.5;
        const burst = (this.load === 'anomaly' && Math.sin(t * 5.7) > 0.72) ? 0.35 : 0;
        const nextA = Math.max(0.08, Math.min(0.96, baseLevel + waveA * variance + burst + this.spike * 0.45));
        const nextB = Math.max(0.08, Math.min(0.94, baseLevel * 0.85 + Math.cos(t * 3.4) * variance * 0.8 + this.spike * 0.35));

        this.seriesA.shift();
        this.seriesA.push(nextA);
        this.seriesB.shift();
        this.seriesB.push(nextB);

        // Shift heatmap column
        this.heatmap.shift();
        const peakRow = this.load === 'surge' ? 3.2 : this.load === 'anomaly' ? (Math.sin(t * 4) > 0 ? 3.8 : 1.0) : 1.5;
        this.heatmap.push(
          Array.from({ length: this.hmRows }, (_, r) =>
            Math.min(1, Math.exp(-Math.pow((r - peakRow) / 1.3, 2)) * (0.55 + 0.45 * nextA))
          )
        );
      }

      const targetGauge = this.mouse.active
        ? this.mouse.x
        : Math.min(0.96, baseLevel + 0.18 * Math.sin(t * 2.1) + this.spike * 0.35);
      this.gaugeVal = lerp(this.gaugeVal, targetGauge, Math.min(1, dt * 8));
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
        this.spike = Math.max(0, this.spike - dt * 2.0);
        this._updateTelemetry(dt, this.rawTime);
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
        case 'sparkline': this._renderSparkline(ctx, w, h, t, pal); break;
        case 'heartbeat': this._renderHeartbeat(ctx, w, h, t, pal); break;
        case 'uptime':    this._renderUptime(ctx, w, h, t, pal); break;
        case 'gauge':     this._renderGauge(ctx, w, h, t, pal); break;
        case 'heatmap':   this._renderHeatmap(ctx, w, h, t, pal); break;
        case 'band':      this._renderBand(ctx, w, h, t, pal); break;
        case 'scatter':   this._renderScatter(ctx, w, h, t, pal); break;
        case 'ring':      this._renderRing(ctx, w, h, t, pal); break;
        case 'histogram': this._renderHistogram(ctx, w, h, t, pal); break;
        default:          this._renderSparkline(ctx, w, h, t, pal); break;
      }

      ctx.restore();
    }

    // Compact 18x18 Live Telemetry Pill
    _renderMini(ctx, w, h, t, pal) {
      const pad = 2.5;
      const uw = w - pad * 2, uh = h - pad * 2;

      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const steps = 8;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const idx = Math.floor(u * (this.seriesA.length - 1));
        const val = this.seriesA[idx];
        const x = pad + u * uw;
        const y = pad + (1 - val) * uh;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Live dot on head
      const lastVal = this.seriesA[this.seriesA.length - 1];
      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(w - pad, pad + (1 - lastVal) * uh, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. SPARKLINE: Live Area Spline with Leading Beacon & Hover Crosshair
    _renderSparkline(ctx, w, h, t, pal) {
      const padX = w * 0.08, topY = h * 0.16, botY = h * 0.82;
      const usableW = w - padX * 2, usableH = botY - topY;
      const n = this.seriesA.length;

      // Subtle horizontal grid lines
      ctx.strokeStyle = rgba(pal.mid, 0.12);
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach(f => {
        const gy = topY + f * usableH;
        ctx.beginPath();
        ctx.moveTo(padX, gy);
        ctx.lineTo(w - padX, gy);
        ctx.stroke();
      });

      // Area fill under sparkline
      ctx.fillStyle = rgba(pal.mid, 0.16);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = padX + (i / (n - 1)) * usableW;
        const y = botY - this.seriesA[i] * usableH;
        if (i === 0) ctx.moveTo(x, botY);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w - padX, botY);
      ctx.closePath();
      ctx.fill();

      // Crisp sparkline stroke
      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = padX + (i / (n - 1)) * usableW;
        const y = botY - this.seriesA[i] * usableH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Leading live beacon or interactive cursor crosshair
      const inspectIdx = this.mouse.active
        ? Math.min(n - 1, Math.max(0, Math.round(this.mouse.x * (n - 1))))
        : n - 1;
      const bx = padX + (inspectIdx / (n - 1)) * usableW;
      const by = botY - this.seriesA[inspectIdx] * usableH;

      if (this.mouse.active) {
        ctx.strokeStyle = rgba(pal.mid, 0.45);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx, topY);
        ctx.lineTo(bx, botY);
        ctx.stroke();
      }

      ctx.fillStyle = rgba(pal.hi, 0.25);
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. HEARTBEAT: Phosphor Server ECG Monitor (P-Q-R-S-T Wave)
    _renderHeartbeat(ctx, w, h, t, pal) {
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const cy = h * 0.54;
      const amp = h * 0.34;
      const sweepU = (t * 0.55) % 1;

      const ecgSample = (phase) => {
        const p = ((phase % 1) + 1) % 1;
        // P wave
        const pWave = 0.18 * Math.exp(-Math.pow((p - 0.22) / 0.04, 2));
        // Q dip
        const qDip = -0.22 * Math.exp(-Math.pow((p - 0.34) / 0.015, 2));
        // R spike
        const rSpike = (0.95 + this.spike * 0.3) * Math.exp(-Math.pow((p - 0.38) / 0.018, 2));
        // S dip
        const sDip = -0.35 * Math.exp(-Math.pow((p - 0.42) / 0.018, 2));
        // T wave
        const tWave = 0.26 * Math.exp(-Math.pow((p - 0.58) / 0.055, 2));
        return pWave + qDip + rSpike + sDip + tWave;
      };

      const steps = 80;
      let headX = padX, headY = cy;

      for (let i = 1; i <= steps; i++) {
        const u0 = (i - 1) / steps;
        const u1 = i / steps;
        const age = ((sweepU - u1) + 1) % 1;
        if (age < 0.06) continue; // Eraser gap ahead of sweep head

        const alpha = Math.pow(1 - age, 1.4) * 0.95;
        const x0 = padX + u0 * usableW;
        const x1 = padX + u1 * usableW;
        const y0 = cy - ecgSample(u0 * 2.2) * amp;
        const y1 = cy - ecgSample(u1 * 2.2) * amp;

        ctx.strokeStyle = age < 0.25 ? rgba(pal.hi, alpha) : rgba(pal.mid, alpha);
        ctx.lineWidth = age < 0.2 ? 2.0 : 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        if (age > 0.06 && age < 0.1) {
          headX = x1;
          headY = y1;
        }
      }

      // Phosphor sweep head dot
      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(headX, headY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. UPTIME: 90-Day SLA Status Bars with Cursor Inspection
    _renderUptime(ctx, w, h, t, pal) {
      const count = 28;
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const barH = 34;
      const gap = 2.6;
      const barW = Math.max(2, (usableW - (count - 1) * gap) / count);

      const hoverIdx = this.mouse.active ? Math.floor(this.mouse.x * count) : -1;

      for (let i = 0; i < count; i++) {
        const x = padX + i * (barW + gap);
        const val = this.seriesA[i % this.seriesA.length];
        const isHovered = i === hoverIdx;
        const isIncident = this.load === 'anomaly' && (i === 11 || i === 21);

        const dynH = barH * (0.72 + val * 0.28 + (isHovered ? 0.18 : 0));
        ctx.fillStyle = isHovered
          ? rgba(pal.hi, 1)
          : isIncident
            ? rgba(pal.hi, 0.35)
            : rgba(pal.mid, 0.55 + val * 0.4);

        ctx.beginPath();
        ctx.roundRect(x, cy - dynH / 2, barW, dynH, 1.5);
        ctx.fill();
      }
    }

    // 4. GAUGE: 240-Degree Radial Velocity & Utilization Tachometer
    _renderGauge(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h * 0.58;
      const r = Math.min(w, h) * 0.38;
      const startA = Math.PI * 0.82;
      const sweepA = Math.PI * 1.36;
      const endA = startA + sweepA;

      // Background arc track
      ctx.strokeStyle = rgba(pal.mid, 0.2);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, endA);
      ctx.stroke();

      // Active value arc
      const valA = startA + sweepA * this.gaugeVal;
      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, valA);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // Precision tick marks around perimeter
      const ticks = 12;
      for (let i = 0; i <= ticks; i++) {
        const a = startA + (i / ticks) * sweepA;
        const lit = (i / ticks) <= this.gaugeVal;
        ctx.strokeStyle = lit ? rgba(pal.hi, 0.85) : rgba(pal.mid, 0.3);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
        ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
        ctx.stroke();
      }

      // Damped Gauge Needle
      const nx = cx + Math.cos(valA) * (r - 9);
      const ny = cy + Math.sin(valA) * (r - 9);
      ctx.strokeStyle = rgba(pal.hi, 0.98);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.fillStyle = rgba(pal.hi, 1);
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. HEATMAP: Rolling Latency Percentile Density Matrix (p50/p95/p99)
    _renderHeatmap(ctx, w, h, t, pal) {
      const padX = w * 0.09, padY = h * 0.16;
      const gap = 3;
      const cellW = (w - padX * 2 - (this.hmCols - 1) * gap) / this.hmCols;
      const cellH = (h - padY * 2 - (this.hmRows - 1) * gap) / this.hmRows;

      for (let c = 0; c < this.hmCols; c++) {
        for (let r = 0; r < this.hmRows; r++) {
          const val = this.heatmap[c][r];
          const x = padX + c * (cellW + gap);
          const y = padY + (this.hmRows - 1 - r) * (cellH + gap);

          ctx.fillStyle = val > 0.68
            ? rgba(pal.hi, Math.min(0.98, val))
            : rgba(pal.mid, Math.max(0.08, val * 0.75));
          ctx.beginPath();
          ctx.roundRect(x, y, cellW, cellH, 2);
          ctx.fill();
        }
      }
    }

    // 6. BAND: Mirrored Ingress / Egress Throughput Differential Stream
    _renderBand(ctx, w, h, t, pal) {
      const padX = w * 0.08;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const maxAmp = h * 0.36;
      const n = this.seriesA.length;

      // Center zero axis
      ctx.strokeStyle = rgba(pal.mid, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, cy);
      ctx.lineTo(w - padX, cy);
      ctx.stroke();

      // Upper stream (Ingress)
      ctx.fillStyle = rgba(pal.hi, 0.16);
      ctx.strokeStyle = rgba(pal.hi, 0.92);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = padX + (i / (n - 1)) * usableW;
        const y = cy - this.seriesA[i] * maxAmp;
        if (i === 0) ctx.moveTo(x, cy);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w - padX, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower stream (Egress)
      ctx.fillStyle = rgba(pal.mid, 0.14);
      ctx.strokeStyle = rgba(pal.mid, 0.72);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = padX + (i / (n - 1)) * usableW;
        const y = cy + this.seriesB[i] * maxAmp * 0.85;
        if (i === 0) ctx.moveTo(x, cy);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w - padX, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 7. SCATTER: Tail-Latency Outlier Cluster & Threshold Ceiling
    _renderScatter(ctx, w, h, t, pal) {
      const padX = w * 0.10, topY = h * 0.18, botY = h * 0.82;
      const usableW = w - padX * 2, usableH = botY - topY;

      const threshY = this.mouse.active
        ? topY + this.mouse.y * usableH
        : topY + usableH * 0.36;

      // SLA Threshold Ceiling Line
      ctx.strokeStyle = rgba(pal.hi, 0.55);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padX, threshY);
      ctx.lineTo(w - padX, threshY);
      ctx.stroke();
      ctx.setLineDash([]);

      this.scatterPts.forEach((pt, i) => {
        const u = (pt.x + t * 0.08) % 1;
        const px = padX + u * usableW;
        const py = botY - (pt.y + (pt.anomaly ? 0.25 : 0) + 0.08 * Math.sin(t * 3 + i)) * usableH;
        const isAbove = py < threshY;

        if (isAbove) {
          ctx.strokeStyle = rgba(pal.hi, 0.35);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isAbove ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.55);
        ctx.beginPath();
        ctx.arc(px, py, isAbove ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 8. RING: Concentric Multi-Core Resource Quota Rings (CPU / RAM / VRAM)
    _renderRing(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const rings = [
        { r: Math.min(w, h) * 0.38, val: this.gaugeVal, hi: true },
        { r: Math.min(w, h) * 0.28, val: 0.45 + 0.25 * Math.sin(t * 1.4 + 1), hi: false },
        { r: Math.min(w, h) * 0.18, val: 0.62 + 0.2 * Math.cos(t * 1.9), hi: false }
      ];

      rings.forEach((rg) => {
        ctx.strokeStyle = rgba(pal.mid, 0.18);
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = rg.hi ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.78);
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, rg.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rg.val);
        ctx.stroke();
        ctx.lineCap = 'butt';
      });
    }

    // 9. HISTOGRAM: Live Response-Time Bucket Distribution & p99 Marker
    _renderHistogram(ctx, w, h, t, pal) {
      const buckets = 18;
      const padX = w * 0.10, botY = h * 0.82;
      const usableW = w - padX * 2, maxH = h * 0.62;
      const gap = 3;
      const barW = (usableW - (buckets - 1) * gap) / buckets;

      const meanCenter = this.mouse.active ? this.mouse.x : (0.42 + 0.12 * Math.sin(t * 1.5));

      for (let i = 0; i < buckets; i++) {
        const u = i / (buckets - 1);
        const bell = Math.exp(-Math.pow((u - meanCenter) / 0.22, 2));
        const val = Math.min(1, bell * (0.75 + 0.25 * Math.sin(t * 4 + i * 0.5)) + this.spike * 0.25);
        const bh = Math.max(3, val * maxH);
        const x = padX + i * (barW + gap);

        ctx.fillStyle = Math.abs(u - meanCenter) < 0.08 ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.55);
        ctx.beginPath();
        ctx.roundRect(x, botY - bh, barW, bh, 1.5);
        ctx.fill();
      }
    }
  }

  function getSnippet({ state = 'sparkline', theme = 'pearl', load = 'nominal', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);
    const pal = THEMES[theme] || THEMES.pearl;

    if (format === 'webcomponent') {
      return `<!-- 1. Include Pulse once -->
<script src="./pulse-core.js"><\/script>

<!-- 2. Drop inside any status page, API dashboard, or telemetry card -->
<pulse-core state="${cleanState}" theme="${theme}" load="${load}" width="${width}" height="${height}"></pulse-core>

<!-- Compact inline live metric pill (18px) -->
<pulse-core state="${cleanState}" theme="${theme}" load="${load}" width="18" height="18"></pulse-core>`;
    }

    if (format === 'react') {
      return `import './pulse-core.js';

export function TelemetryCard() {
  return (
    <div className="rounded-2xl bg-[#090b11] border border-white/10 p-4">
      <pulse-core
        state="${cleanState}"
        theme="${theme}"
        load="${load}"
        width="${width}"
        height="${height}"
      />
    </div>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Pulse "${cleanState}" real-time telemetry micro-chart (theme: "${theme}", load: "${load}") to this project:
1. Copy \`pulse-core.js\` into the project and import it on the client.
2. Render \`<pulse-core state="${cleanState}" theme="${theme}" load="${load}" width="${width}" height="${height}"></pulse-core>\` inside the status card or KPI header.
3. Optional: push live data points programmatically via \`element.pushValue(0.84)\` or trigger a traffic spike with \`element.injectSpike()\`.`;
    }

    // Standalone zero-dependency HTML5 Canvas sparkline snippet
    return `<canvas id="pulse-${cleanState}" style="width:${width}px;height:${height}px;display:block;"></canvas>
<script>
(function(){
  const c = document.getElementById('pulse-${cleanState}'), ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio||1, 2), W = ${width}, H = ${height};
  c.width = W*dpr; c.height = H*dpr;
  const hi = [${pal.hi}], mid = [${pal.mid}];
  const rgba = (rgb,a) => \`rgba(\${rgb[0]},\${rgb[1]},\${rgb[2]},\${Math.max(0,Math.min(1,a)).toFixed(3)})\`;
  const pts = Array.from({length:32}, (_,i)=>0.4+0.2*Math.sin(i*0.3));
  let last = performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    if(now - last > 65){ last = now; pts.shift(); pts.push(0.45 + 0.25*Math.sin(now*0.003) + 0.15*Math.cos(now*0.007)); }
    ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
    const px = W*0.08, top = H*0.18, bot = H*0.82, uw = W - px*2, uh = bot - top;
    ctx.strokeStyle = rgba(hi, 0.95); ctx.lineWidth = 1.8; ctx.beginPath();
    pts.forEach((v,i)=>{ const x = px + (i/(pts.length-1))*uw, y = bot - v*uh; i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y); });
    ctx.stroke();
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();
<\/script>`;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('pulse-core')) {
    class PulseCoreElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'load', 'width', 'height', 'size', 'paused', 'speed'];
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
        this.instance = new PulseInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'sparkline',
          load: this.getAttribute('load') || 'nominal',
          paused: this.getAttribute('paused') === 'true',
          speed: parseFloat(this.getAttribute('speed') || '1.0')
        });
      }
      attributeChangedCallback(name, oldVal, newVal) {
        if (!this.instance || oldVal === newVal) return;
        if (name === 'theme') this.instance.setTheme(newVal);
        if (name === 'state') this.instance.setState(newVal);
        if (name === 'load') this.instance.setLoad(newVal);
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
      setLoad(l) { this.setAttribute('load', l); }
      pushValue(v) { this.instance?.pushValue(v); }
      injectSpike() { this.instance?.injectSpike(); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define('pulse-core', PulseCoreElement);
  }

  global.Pulse = {
    Instance: PulseInstance,
    THEMES,
    getSnippet
  };
})(window);
