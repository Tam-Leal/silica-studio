/**
 * CHRONOS | AI Reasoning Loaders, Chain-of-Thought & Agent Progress Visualizers (<chronos-core>)
 * Pure Vanilla JS Web Component | Zero Dependencies
 *
 * 9 Interactive AI Reasoning & Execution Progress Visualizers for Chat UIs, Agents & DevTools:
 *   thought | shimmer | codescan | rag | context | toolcall | sandbox | diffusion | swarm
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
    cot: 'thought',
    thinking: 'thought',
    skeleton: 'shimmer',
    loader: 'shimmer',
    ast: 'codescan',
    scan: 'codescan',
    retrieval: 'rag',
    search: 'rag',
    tokens: 'context',
    window: 'context',
    mcp: 'toolcall',
    function: 'toolcall',
    build: 'sandbox',
    pipeline: 'sandbox',
    denoise: 'diffusion',
    image: 'diffusion',
    agents: 'swarm',
    multiagent: 'swarm'
  };

  function normalizeState(name) {
    return STATE_ALIASES[name] || name || 'thought';
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class ChronosInstance {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'pearl';
      this.state = normalizeState(options.state);
      this.phase = options.phase || 'running'; // 'running' | 'fast' | 'done'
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
      // Code lines for codescan
      this.codeLines = [
        { indent: 0.00, w: 0.48 },
        { indent: 0.08, w: 0.62 },
        { indent: 0.16, w: 0.54 },
        { indent: 0.16, w: 0.70 },
        { indent: 0.08, w: 0.42 },
        { indent: 0.00, w: 0.34 }
      ];

      // RAG chunks flying into context core
      this.ragChunks = Array.from({ length: 12 }, (_, i) => ({
        lane: i % 3,
        offset: (i / 12),
        speed: 0.32 + (i % 4) * 0.08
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
        this.triggerPulse();
      };

      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);
      this.canvas.addEventListener('mousedown', this._onDown);
    }

    triggerPulse() {
      this.pulse = 1.0;
      this.rawTime += 0.8;
    }

    setTheme(theme) {
      if (THEMES[theme]) this.theme = theme;
    }

    setState(state) {
      this.state = normalizeState(state);
    }

    setPhase(phase) {
      this.phase = phase || 'running';
    }

    destroy() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
      this.canvas.removeEventListener('mousedown', this._onDown);
    }

    _getProgress(t) {
      if (this.phase === 'done') return 1.0;
      if (this.mouse.active) return this.mouse.x;
      return (t * 0.28) % 1;
    }

    _loop(now) {
      this._raf = requestAnimationFrame(this._loop);
      if (this.canvas.offsetParent === null) {
        this.lastTs = now;
        return;
      }
      const dt = Math.min((now - this.lastTs) / 1000, 0.1);
      this.lastTs = now;

      const phaseSpeed = this.phase === 'fast' ? 2.0 : 1.0;
      if (!this.paused) {
        this.rawTime += dt * this.speedMult * phaseSpeed;
        this.pulse = Math.max(0, this.pulse - dt * 2.2);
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
        case 'thought':   this._renderThought(ctx, w, h, t, pal); break;
        case 'shimmer':   this._renderShimmer(ctx, w, h, t, pal); break;
        case 'codescan':  this._renderCodeScan(ctx, w, h, t, pal); break;
        case 'rag':       this._renderRAG(ctx, w, h, t, pal); break;
        case 'context':   this._renderContext(ctx, w, h, t, pal); break;
        case 'toolcall':  this._renderToolCall(ctx, w, h, t, pal); break;
        case 'sandbox':   this._renderSandbox(ctx, w, h, t, pal); break;
        case 'diffusion': this._renderDiffusion(ctx, w, h, t, pal); break;
        case 'swarm':     this._renderSwarm(ctx, w, h, t, pal); break;
        default:          this._renderThought(ctx, w, h, t, pal); break;
      }

      ctx.restore();
    }

    // Compact 18x18 Inline AI Reasoning Spinner / Check Pill
    _renderMini(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const r = Math.min(w, h) * 0.38;

      if (this.phase === 'done') {
        ctx.strokeStyle = rgba(pal.hi, 0.95);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx - r * 0.42, cy);
        ctx.lineTo(cx - r * 0.1, cy + r * 0.35);
        ctx.lineTo(cx + r * 0.48, cy - r * 0.32);
        ctx.stroke();
        return;
      }

      // Orbital reasoning arc + pulsing core
      ctx.strokeStyle = rgba(pal.mid, 0.3);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r, t * 3.2, t * 3.2 + Math.PI * 0.85);
      ctx.stroke();
      ctx.lineCap = 'butt';

      ctx.fillStyle = rgba(pal.hi, 0.9);
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8 + 0.6 * Math.sin(t * 5), 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. THOUGHT: Staged Chain-of-Thought Reasoning Tree (4 Steps)
    _renderThought(ctx, w, h, t, pal) {
      const steps = [
        { label: 'PARSE_INTENT', w: 0.48 },
        { label: 'RETRIEVE_CTX', w: 0.62 },
        { label: 'SYNTH_LOGIC',  w: 0.55 },
        { label: 'VERIFY_OUT',   w: 0.44 }
      ];
      const prog = this._getProgress(t); // 0 -> 1
      const activeIdx = this.phase === 'done' ? 4 : Math.floor(prog * steps.length);

      const startX = w * 0.18;
      const topY = h * 0.18;
      const stepY = (h * 0.64) / (steps.length - 1);

      // Vertical spine line
      ctx.strokeStyle = rgba(pal.mid, 0.25);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(startX, topY);
      ctx.lineTo(startX, topY + stepY * (steps.length - 1));
      ctx.stroke();

      // Active spine progress
      const filledH = Math.min(1, prog * 1.15) * stepY * (steps.length - 1);
      ctx.strokeStyle = rgba(pal.hi, 0.9);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(startX, topY);
      ctx.lineTo(startX, topY + filledH);
      ctx.stroke();

      steps.forEach((st, i) => {
        const y = topY + i * stepY;
        const isDone = i < activeIdx;
        const isCurrent = i === activeIdx;

        // Node circle
        if (isCurrent) {
          ctx.fillStyle = rgba(pal.hi, 0.22);
          ctx.beginPath();
          ctx.arc(startX, y, 7.5 + Math.sin(t * 7) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = (isDone || isCurrent) ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.35);
        ctx.beginPath();
        ctx.arc(startX, y, isCurrent ? 3.8 : 3.0, 0, Math.PI * 2);
        ctx.fill();

        // Reasoning bar next to node
        const barMaxW = (w * 0.64) * st.w;
        const barX = startX + 16;
        ctx.fillStyle = rgba(pal.mid, 0.16);
        ctx.beginPath();
        ctx.roundRect(barX, y - 4, barMaxW, 8, 3);
        ctx.fill();

        if (isDone || isCurrent) {
          const subFill = isDone ? 1 : ((prog * steps.length) % 1);
          ctx.fillStyle = isCurrent ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.65);
          ctx.beginPath();
          ctx.roundRect(barX, y - 4, barMaxW * subFill, 8, 3);
          ctx.fill();
        }
      });
    }

    // 2. SHIMMER: Photonic AI Skeleton Loader with Token Emergence
    _renderShimmer(ctx, w, h, t, pal) {
      const padX = w * 0.12;
      const usableW = w - padX * 2;
      const rows = [
        { y: h * 0.25, w: 0.55, h: 10 },
        { y: h * 0.44, w: 0.92, h: 8 },
        { y: h * 0.60, w: 0.84, h: 8 },
        { y: h * 0.76, w: 0.66, h: 8 }
      ];

      const sweepX = this.mouse.active ? this.mouse.x : ((t * 0.65) % 1.4) - 0.2;

      rows.forEach((r) => {
        const rw = usableW * r.w;
        // Base skeleton bar
        ctx.fillStyle = rgba(pal.mid, 0.16);
        ctx.beginPath();
        ctx.roundRect(padX, r.y - r.h / 2, rw, r.h, 4);
        ctx.fill();

        // Segmented glowing shimmer wave passing across the skeleton
        const segs = 16;
        const segW = rw / segs;
        for (let s = 0; s < segs; s++) {
          const sx = padX + s * segW;
          const normX = (sx - padX) / usableW;
          const dist = Math.abs(normX - sweepX);
          if (dist < 0.24 || this.phase === 'done') {
            const intensity = this.phase === 'done' ? 0.65 : Math.exp(-Math.pow(dist / 0.12, 2));
            ctx.fillStyle = rgba(pal.hi, intensity * 0.92);
            ctx.beginPath();
            ctx.roundRect(sx, r.y - r.h / 2, segW + 1, r.h, 3);
            ctx.fill();
          }
        }
      });
    }

    // 3. CODESCAN: AST Syntax Laser Scanner & Symbol Highlighter
    _renderCodeScan(ctx, w, h, t, pal) {
      const padX = w * 0.14;
      const usableW = w - padX * 2;
      const topY = h * 0.18;
      const rowStep = (h * 0.64) / (this.codeLines.length - 1);

      const scanRatio = this.mouse.active
        ? this.mouse.y
        : (0.5 + 0.46 * Math.sin(t * 2.1));
      const scanY = h * 0.12 + scanRatio * (h * 0.76);

      this.codeLines.forEach((ln, idx) => {
        const y = topY + idx * rowStep;
        const x = padX + ln.indent * usableW;
        const lw = ln.w * usableW;
        const dist = Math.abs(y - scanY);
        const hit = Math.max(0, 1 - dist / 18);

        // Line number dot
        ctx.fillStyle = hit > 0.3 ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.35);
        ctx.beginPath();
        ctx.arc(padX - 10, y, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // AST token blocks on line
        const tok1 = lw * 0.35;
        const tok2 = lw * 0.55;
        ctx.fillStyle = hit > 0.25 ? rgba(pal.hi, 0.4 + hit * 0.55) : rgba(pal.mid, 0.22);
        ctx.beginPath();
        ctx.roundRect(x, y - 3.5, tok1, 7, 2.5);
        ctx.roundRect(x + tok1 + 6, y - 3.5, tok2, 7, 2.5);
        ctx.fill();
      });

      // Horizontal laser scanline beam
      ctx.strokeStyle = rgba(pal.hi, 0.92);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padX - 16, scanY);
      ctx.lineTo(w - padX + 10, scanY);
      ctx.stroke();
    }

    // 4. RAG: Vector Document Chunk Retrieval Funnel
    _renderRAG(ctx, w, h, t, pal) {
      const targetX = w * 0.78, targetY = h / 2;
      const laneYs = [h * 0.22, h * 0.50, h * 0.78];

      // Draw funnel guide lines from 3 document lanes to context core
      laneYs.forEach((ly) => {
        ctx.strokeStyle = rgba(pal.mid, 0.2);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(w * 0.14, ly);
        ctx.bezierCurveTo(w * 0.45, ly, w * 0.52, targetY, targetX, targetY);
        ctx.stroke();
      });

      // Flying document shards along bezier curves
      this.ragChunks.forEach((ch) => {
        const u = this.phase === 'done' ? 0.95 : ((t * ch.speed + ch.offset) % 1);
        const y0 = laneYs[ch.lane];
        const x = lerp(w * 0.14, targetX, u);
        const ease = u * u * (3 - 2 * u);
        const y = lerp(y0, targetY, ease);

        ctx.fillStyle = u > 0.7 ? rgba(pal.hi, 0.96) : rgba(pal.mid, 0.65);
        ctx.beginPath();
        ctx.roundRect(x - 6, y - 3.5, 12, 7, 2);
        ctx.fill();
      });

      // Context Synthesis Core on right
      const pulseR = 13 + Math.sin(t * 5) * 2;
      ctx.fillStyle = rgba(pal.mid, 0.18);
      ctx.beginPath();
      ctx.arc(targetX, targetY, pulseR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgba(pal.hi, 0.95);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(targetX, targetY, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      ctx.arc(targetX, targetY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. CONTEXT: Segmented 128k Token Context Window Buffer
    _renderContext(ctx, w, h, t, pal) {
      const padX = w * 0.10;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const slots = 20;
      const gap = 3;
      const slotW = (usableW - (slots - 1) * gap) / slots;
      const slotH = 28;

      const prog = this._getProgress(t);
      const filledSlots = Math.max(2, Math.round(prog * slots));

      // Outer buffer frame
      ctx.strokeStyle = rgba(pal.mid, 0.35);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(padX - 6, cy - slotH / 2 - 6, usableW + 12, slotH + 12, 7);
      ctx.stroke();

      for (let i = 0; i < slots; i++) {
        const x = padX + i * (slotW + gap);
        const isSystem = i < 4;
        const isFilled = i < filledSlots;
        const isHead = i === filledSlots - 1;

        if (isFilled) {
          ctx.fillStyle = (isHead || isSystem) ? rgba(pal.hi, 0.95) : rgba(pal.mid, 0.68);
        } else {
          ctx.fillStyle = rgba(pal.mid, 0.12);
        }
        ctx.beginPath();
        ctx.roundRect(x, cy - slotH / 2, slotW, slotH, 2.5);
        ctx.fill();
      }
    }

    // 6. TOOLCALL: MCP / Function Call Handshake Loop (Agent <-> Runtime)
    _renderToolCall(ctx, w, h, t, pal) {
      const leftX = w * 0.22, rightX = w * 0.78, cy = h / 2;
      const prog = (t * 0.75) % 1;
      const isReturn = prog >= 0.5;
      const localU = isReturn ? (prog - 0.5) * 2 : prog * 2;

      // Upper outbound request track & lower inbound response track
      ctx.strokeStyle = rgba(pal.mid, 0.28);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(leftX, cy - 12);
      ctx.lineTo(rightX, cy - 12);
      ctx.moveTo(rightX, cy + 12);
      ctx.lineTo(leftX, cy + 12);
      ctx.stroke();

      // Travelling JSON payload packet
      const pktX = isReturn ? lerp(rightX, leftX, localU) : lerp(leftX, rightX, localU);
      const pktY = isReturn ? cy + 12 : cy - 12;

      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      ctx.roundRect(pktX - 8, pktY - 4, 16, 8, 3);
      ctx.fill();

      // Left node (AI Agent) & Right node (MCP Tool Box)
      [leftX, rightX].forEach((nx, idx) => {
        const active = (idx === 0 && isReturn && localU > 0.7) || (idx === 1 && !isReturn && localU > 0.7);
        ctx.fillStyle = rgba(pal.mid, 0.16);
        ctx.strokeStyle = active ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.65);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(nx - 18, cy - 22, 36, 44, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = rgba(pal.hi, 0.92);
        ctx.beginPath();
        ctx.arc(nx, cy, active ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 7. SANDBOX: 4-Stage Build, Test & Verify Pipeline
    _renderSandbox(ctx, w, h, t, pal) {
      const stages = 4;
      const padX = w * 0.14;
      const usableW = w - padX * 2;
      const cy = h / 2;
      const stepX = usableW / (stages - 1);
      const prog = this._getProgress(t);

      // Base pipeline track
      ctx.strokeStyle = rgba(pal.mid, 0.25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, cy);
      ctx.lineTo(w - padX, cy);
      ctx.stroke();

      // Active progress track
      ctx.strokeStyle = rgba(pal.hi, 0.92);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(padX, cy);
      ctx.lineTo(padX + usableW * prog, cy);
      ctx.stroke();

      for (let i = 0; i < stages; i++) {
        const x = padX + i * stepX;
        const stageThreshold = i / (stages - 1);
        const passed = prog >= stageThreshold - 0.02;

        ctx.fillStyle = '#06070b';
        ctx.strokeStyle = passed ? rgba(pal.hi, 0.98) : rgba(pal.mid, 0.45);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (passed) {
          ctx.fillStyle = rgba(pal.hi, 0.98);
          ctx.beginPath();
          ctx.arc(x, cy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 8. DIFFUSION: Progressive Latent Denoising Matrix
    _renderDiffusion(ctx, w, h, t, pal) {
      const cols = 11, rows = 5;
      const padX = w * 0.14, padY = h * 0.18;
      const gap = 4;
      const cellW = (w - padX * 2 - (cols - 1) * gap) / cols;
      const cellH = (h - padY * 2 - (rows - 1) * gap) / rows;
      const prog = this._getProgress(t); // 0 = noisy static -> 1 = converged crystal

      const cx = (cols - 1) / 2, cy = (rows - 1) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const distCenter = Math.hypot((c - cx) / cx, (r - cy) / cy);
          const targetPattern = distCenter < 0.72 ? 0.92 : 0.15;
          const noise = 0.5 + 0.5 * Math.sin(t * 14 + c * 3.7 + r * 5.3);
          const val = lerp(noise, targetPattern, prog);

          const x = padX + c * (cellW + gap);
          const y = padY + r * (cellH + gap);

          ctx.fillStyle = val > 0.68 ? rgba(pal.hi, val) : rgba(pal.mid, val * 0.75);
          ctx.beginPath();
          ctx.roundRect(x, y, cellW, cellH, 2.5);
          ctx.fill();
        }
      }
    }

    // 9. SWARM: Parallel Subagent Orbit & Consensus Convergence
    _renderSwarm(ctx, w, h, t, pal) {
      const cx = w / 2, cy = h / 2;
      const prog = this._getProgress(t);
      const orbitR = lerp(Math.min(w, h) * 0.36, Math.min(w, h) * 0.22, prog);
      const agents = 4;

      // Orbit ring
      ctx.strokeStyle = rgba(pal.mid, 0.25);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < agents; i++) {
        const angle = (i / agents) * Math.PI * 2 + t * 1.6;
        const ax = cx + Math.cos(angle) * orbitR;
        const ay = cy + Math.sin(angle) * orbitR;

        // Synaptic tether to coordinator
        ctx.strokeStyle = rgba(pal.mid, 0.35 + prog * 0.45);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ax, ay);
        ctx.stroke();

        // Subagent satellite node
        ctx.fillStyle = rgba(pal.hi, 0.96);
        ctx.beginPath();
        ctx.arc(ax, ay, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central Coordinator Core
      ctx.fillStyle = rgba(pal.hi, 0.98);
      ctx.beginPath();
      ctx.arc(cx, cy, 6 + prog * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function getSnippet({ state = 'thought', theme = 'pearl', phase = 'running', width = 280, height = 140, format = 'webcomponent' } = {}) {
    const cleanState = normalizeState(state);
    const pal = THEMES[theme] || THEMES.pearl;

    if (format === 'webcomponent') {
      return `<!-- 1. Include Chronos once -->
<script src="./chronos-core.js"><\/script>

<!-- 2. Drop inside any AI reasoning drawer, agent card, or build modal -->
<chronos-core state="${cleanState}" theme="${theme}" phase="${phase}" width="${width}" height="${height}"></chronos-core>

<!-- Compact inline AI "Thinking..." spinner pill (18px) -->
<chronos-core state="${cleanState}" theme="${theme}" phase="${phase}" width="18" height="18"></chronos-core>`;
    }

    if (format === 'react') {
      return `import './chronos-core.js';

export function AgentThinkingCard({ isDone = false }) {
  return (
    <div className="rounded-2xl bg-[#090b11] border border-white/10 p-4">
      <chronos-core
        state="${cleanState}"
        theme="${theme}"
        phase={isDone ? 'done' : 'running'}
        width="${width}"
        height="${height}"
      />
    </div>
  );
}`;
    }

    if (format === 'agent') {
      return `Add the Chronos "${cleanState}" AI reasoning & execution progress visualizer (theme: "${theme}") to this project:
1. Copy \`chronos-core.js\` into the project and import it on the client.
2. Render \`<chronos-core state="${cleanState}" theme="${theme}" phase="running" width="${width}" height="${height}"></chronos-core>\` while the AI agent or task is running.
3. For inline chat reasoning pills ("Thinking..."), render \`<chronos-core state="${cleanState}" theme="${theme}" width="18" height="18"></chronos-core>\` and set \`phase="done"\` when completed.`;
    }

    // Standalone zero-dependency HTML5 Canvas snippet
    return `<canvas id="chronos-${cleanState}" style="width:${width}px;height:${height}px;display:block;"></canvas>
<script>
(function(){
  const c = document.getElementById('chronos-${cleanState}'), ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio||1, 2), W = ${width}, H = ${height};
  c.width = W*dpr; c.height = H*dpr;
  const hi = [${pal.hi}], mid = [${pal.mid}];
  const rgba = (rgb,a) => \`rgba(\${rgb[0]},\${rgb[1]},\${rgb[2]},\${Math.max(0,Math.min(1,a)).toFixed(3)})\`;
  let t0 = performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    const t = (now - t0)/1000, prog = (t*0.3)%1;
    ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
    const steps = 4, sx = W*0.2, topY = H*0.2, stepY = (H*0.6)/(steps-1);
    ctx.strokeStyle = rgba(mid, 0.3); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, topY); ctx.lineTo(sx, topY + stepY*(steps-1)); ctx.stroke();
    for(let i=0; i<steps; i++){
      const y = topY + i*stepY, active = i <= Math.floor(prog*steps);
      ctx.fillStyle = active ? rgba(hi, 0.95) : rgba(mid, 0.3);
      ctx.beginPath(); ctx.arc(sx, y, 3.5, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(sx + 14, y - 3.5, (W*0.5)*(active ? 1 : 0.4), 7, 3); ctx.fill();
    }
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();
<\/script>`;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('chronos-core')) {
    class ChronosCoreElement extends HTMLElement {
      static get observedAttributes() {
        return ['theme', 'state', 'phase', 'width', 'height', 'size', 'paused', 'speed'];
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
        this.instance = new ChronosInstance(canvas, {
          theme: this.getAttribute('theme') || 'pearl',
          state: this.getAttribute('state') || 'thought',
          phase: this.getAttribute('phase') || 'running',
          paused: this.getAttribute('paused') === 'true',
          speed: parseFloat(this.getAttribute('speed') || '1.0')
        });
      }
      attributeChangedCallback(name, oldVal, newVal) {
        if (!this.instance || oldVal === newVal) return;
        if (name === 'theme') this.instance.setTheme(newVal);
        if (name === 'state') this.instance.setState(newVal);
        if (name === 'phase') this.instance.setPhase(newVal);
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
      setPhase(p) { this.setAttribute('phase', p); }
      triggerPulse() { this.instance?.triggerPulse(); }
      disconnectedCallback() { this.instance?.destroy(); }
    }
    customElements.define('chronos-core', ChronosCoreElement);
  }

  global.Chronos = {
    Instance: ChronosInstance,
    THEMES,
    getSnippet
  };
})(window);
