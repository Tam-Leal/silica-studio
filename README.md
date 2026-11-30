<div align="center">
  <img src="./assets/logo.svg" width="72" height="72" alt="Silica Studio Logo" />
  <h1>Silica Studio</h1>
  <p>7 zero-dependency Canvas 2D and Web Audio UI engines for production developer platforms.</p>
  <br />
  <img src="./assets/preview.png" width="100%" alt="Silica Studio Interface Preview" />
  <br /><br />
  <table>
    <tr>
      <td width="33%" align="center">
        <img src="./assets/card-kinetix.png" width="100%" alt="Kinetix Edge Mesh Routing" />
      </td>
      <td width="33%" align="center">
        <img src="./assets/card-sonix.png" width="100%" alt="Sonix Primary Vocal Stream" />
      </td>
      <td width="33%" align="center">
        <img src="./assets/card-pulse.png" width="100%" alt="Pulse Cluster Heartbeat ECG" />
      </td>
    </tr>
  </table>
</div>

<br />

---

## Overview

Silica Studio provides 63 production-grade visual states and synthesized audio presets across 7 self-contained micro-engines. Each engine is authored in pure, vanilla JavaScript with zero third-party dependencies (no Three.js, no WebGL compile overhead, no external audio assets).

Every engine registers its own standard Web Component automatically on import, allowing immediate use in vanilla HTML, React, Next.js, Vue, Svelte, or Astro.

---

## The 7 Engines

| Package | Custom Element | What it renders | Real-World Production Context |
| :--- | :--- | :--- | :--- |
| [**Aether**](./aether) | `<aether-core>` | Volumetric ambient backdrops, liquid auroras, 3D perspective grids, and spotlights. | **Hero Sections, Welcome Canvases & Login Screens** |
| [**Kinetix**](./kinetix) | `<kinetix-core>` | Real-time system topology, routing meshes, 3D vectors, and DAG execution cascades. | **Architecture Bento Grids & Infrastructure Pages** |
| [**Sonix**](./sonix) | `<sonix-core>` | Acoustic voice ribbons, 24-band studio spectrum, and live microphone binding. | **Spatial Voice Dashboards & Audio Telemetry** |
| [**Tactile**](./tactile) | `<tactile-core>` | Zero-MP3 synthesized UI sound engine (9 presets) and haptic visualizers. | **Command Palettes (`Cmd+K`), Keypads & Buttons** |
| [**Cipher**](./cipher) | `<cipher-core>` | Kinetic typography, rolling mechanical pricing odometers, and privacy particle veils. | **SaaS Pricing Tables & Secret API Key Vaults** |
| [**Chronos**](./chronos) | `<chronos-core>` | Hierarchical reasoning trees, AST syntax laser scanners, and step pipelines. | **Deterministic Runtime & Compiler Inspectors** |
| [**Pulse**](./pulse) | `<pulse-core>` | High-frequency sparklines, server ECG monitors, latency heatmaps, and SLA uptime bars. | **Global Telemetry & Cloud Status Pages** |

---

## Live Interactive Portal

To launch the master unified studio locally:

```bash
# Option A: Open directly in your browser
open index.html

# Option B: Run via any static HTTP server
python -m http.server 8080
# Visit: http://localhost:8080
```

The portal provides two synchronized perspectives:
1. **Applications (Showcase):** Real-world developer platform layouts showing multiple heroes, system topology bento grids, voice consoles, fintech keypads, and SLA dashboards.
2. **Presets (9x Gallery):** The complete 3x3 gallery of all 9 presets per engine with instant theme switching (Pearl, Indigo, Emerald, Amber, Cyan, Crimson) and 1-click code export (`Web Component`, `Standalone`, `React`, or `Agent Prompt`).

---

## Quick Start

### 1. Direct Web Component Usage

Include the engine script on your page. The custom element is registered automatically:

```html
<!-- Ambient Hero Background -->
<script src="./aether/aether-core.js"></script>
<div style="position: relative; overflow: hidden; min-height: 480px;">
  <aether-core state="horizon" theme="pearl" intensity="balanced" style="position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0;"></aether-core>
  <div style="position: relative; z-index: 1;">
    <h1>The Distributed Edge Kernel</h1>
  </div>
</div>

<!-- Zero-MP3 Synthesized UI Sound -->
<script src="./tactile/tactile-core.js"></script>
<button data-tactile="chime">Deploy to Production</button>

<!-- Inertial Rolling Price Odometer -->
<script src="./cipher/cipher-core.js"></script>
<cipher-core state="odometer" theme="pearl" text="$119.00/MO" width="260" height="80"></cipher-core>

<!-- Real-Time Telemetry Sparkline -->
<script src="./pulse/pulse-core.js"></script>
<pulse-core state="sparkline" theme="emerald" load="nominal" width="240" height="120"></pulse-core>
```

### 2. React / Next.js Integration

Wrap any engine in a lightweight component using standard `useEffect` or direct custom element tags:

```tsx
import { useEffect } from "react";

export function HeroBackdrop() {
  useEffect(() => {
    import("./aether/aether-core.js");
  }, []);

  return (
    <div className="relative overflow-hidden w-full h-[500px]">
      {/* @ts-ignore */}
      <aether-core
        state="nebula"
        theme="indigo"
        intensity="balanced"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0 }}
      />
      <div className="relative z-10 flex items-center justify-center h-full">
        <h1 className="text-4xl font-bold text-white">Next-Gen Interface</h1>
      </div>
    </div>
  );
}
```

### 3. Programmatic Audio API (Tactile & Sonix)

```javascript
// Synthesize instant feedback without loading external audio files
window.Tactile.play("click");  // Micro-switch snap (1.4kHz to 210Hz)
window.Tactile.play("chime");  // Harmonic C5-G5-E6 triad chord
window.Tactile.play("error");  // Dual-pulse damped bass impact

// Bind live microphone stream to audio visualizers
await window.Sonix.enableMic();
```

---

## GitHub Pages Deployment

This repository is pre-configured for instant zero-config publishing via GitHub Pages:

1. Push this repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit of Silica Studio"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
2. In your repository on GitHub, go to **Settings** > **Pages**.
3. Under **Build and deployment**:
   - **Source**: Select **GitHub Actions** (the included workflow at `.github/workflows/pages.yml` will automatically build and publish).
   - *Alternatively*, select **Deploy from a branch**, choose `main`, and select `/ (root)`.
4. Your portal will be live at `https://<your-username>.github.io/<your-repo-name>/`.

---

## Project Structure

```text
silica-studio/
├── index.html                   # Master Portal (Showcase + 9x Preset Gallery)
├── README.md                    # Suite documentation
├── LICENSE                      # MIT License
├── llms.txt                     # AI agent and LLM integration spec
├── .gitignore                   # Git exclusion rules
├── .github/
│   └── workflows/
│       └── pages.yml            # Automated GitHub Pages CI/CD workflow
│
├── assets/
│   ├── logo.svg                 # Silica Studio emblem
│   ├── preview.png              # Master Portal screenshot (Aether Hero)
│   ├── card-kinetix.png         # Kinetix Edge Mesh Routing card
│   ├── card-sonix.png           # Sonix Primary Vocal Stream card
│   └── card-pulse.png           # Pulse Cluster Heartbeat ECG card
│
├── aether/                      # Ambient Hero Backdrops (<aether-core>)
├── kinetix/                     # System Architecture Simulations (<kinetix-core>)
├── sonix/                       # Voice & Acoustic Telemetry (<sonix-core>)
├── tactile/                     # Synthesized UI Sounds & Haptics (<tactile-core>)
├── cipher/                      # Kinetic Typography & Odometers (<cipher-core>)
├── chronos/                     # Runtime & Reasoning Inspectors (<chronos-core>)
└── pulse/                       # Telemetry & SLA Micro-Charts (<pulse-core>)
```

---

## Specifications

- **Runtime Footprint:** Pure Canvas 2D and Web Audio API. Zero dependencies.
- **Rendering Performance:** 60 FPS requestAnimationFrame with offscreen canvas compositing.
- **Color Themes:** 6 reactive design tokens (`pearl`, `indigo`, `emerald`, `amber`, `cyan`, `crimson`).
- **Browser Compatibility:** Chrome, Safari, Firefox, Edge, and mobile WebKit.

---

## License

[MIT](./LICENSE) Copyright (c) 2026 Tam-Leal
