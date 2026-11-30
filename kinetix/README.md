# Kinetix

Real-time interactive system and telemetry simulations for Bento grids, developer tools, and AI interfaces. Hover or click to interact with the physics, switch color palettes, and copy a ready-to-paste snippet for your site.

![Demo: 9 interactive system simulations, color themes, and instant code copy](docs/demo.gif)

**Live demo:** https://tam-leal.github.io/kinetix/

## Features

- 9 distinct interactive architecture simulations (`mesh`, `vector`, `stream`, `radar`, `shield`, `lattice`, `cascade`, `neural`, `sync`)
- Rendered on a plain 2D HTML5 Canvas with real 3D projection, magnetic cursor physics, and live telemetry animations
- Automatic Level-of-Detail (Auto-LOD): renders full system simulations inside Bento cards (`240x120`) and switches to crisp compact glyphs at inline badge sizes (`18px` to `24px`)
- Interactive cursor physics on every simulation (magnetic node deflection, 3D vector query tracking, synchronization gates, radar angle lock, and click pulses)
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone` HTML/Canvas, `React`, or `Agent Prompt`)
- Plain HTML, CSS, and vanilla JavaScript. Zero dependencies, no build step required

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Or serve the folder with any static server, for example `python -m http.server 8080`, then open http://localhost:8080/.

## Use it in your project

If you are using an AI coding agent or integrating manually, copy `kinetix-core.js` into your project and include it once on the page:

```html
<script src="./kinetix-core.js"></script>

<!-- Bento feature card visual (280x140) -->
<kinetix-core state="mesh" theme="pearl" width="280" height="140"></kinetix-core>

<!-- Inline telemetry pill (18x18) -->
<kinetix-core state="vector" theme="pearl" width="18" height="18"></kinetix-core>
```

If you only want a single simulation without adding `kinetix-core.js`, open the playground, click the `</>` icon on any card, select **Standalone**, and copy the self-contained `<canvas>` snippet.

## Simulations

| State | Title | Description |
| --- | --- | --- |
| `mesh` | Edge Mesh Routing | Multi-region node topology with magnetic cursor deflection and real-time packet trails. |
| `vector` | 3D Vector Embeddings | Rotating 3D semantic point cloud with live K-nearest neighbor similarity beams. |
| `stream` | Token Context Stream | Parallel high-throughput token lanes passing through an interactive synchronization gate. |
| `radar` | Telemetry Radar Sweep | Radial polar telemetry scanner that locks onto cursor angle and illuminates anomaly blips. |
| `shield` | Zero-Trust Shield | Counter-rotating cryptographic barrier rings deflecting incoming probes with arc flashes. |
| `lattice` | Elastic Compute Lattice | Harmonic compute matrix that ripples and scales dynamically around cursor proximity. |
| `cascade` | Multi-Agent DAG Cascade | Directed acyclic execution graph splitting tasks across parallel worker nodes and merging. |
| `neural` | Synaptic Attention Layers | Multi-layer perceptron firing live attention weights and activation bursts across hidden units. |
| `sync` | Harmonic State Sync | Three distributed frequency ribbons converging into phase-locked consensus on hover. |

## Themes and options

Pass any of these attributes to `<kinetix-core>`:

| Attribute | Default | Description |
| --- | --- | --- |
| `state` | `mesh` | Any of the 9 simulations listed above. |
| `theme` | `pearl` | Color palette: `pearl`, `indigo`, `emerald`, `amber`, `cyan`, or `crimson`. |
| `width` | `240` | Width in pixels (for example `280` for Bento cards or `18` for inline badges). |
| `height` | `128` | Height in pixels (for example `140` for Bento cards or `18` for inline badges). |
| `speed` | `1.0` | Animation speed multiplier. |
| `paused` | `false` | Set to `true` to freeze the simulation. |

## Project structure

```
kinetix/
|-- index.html                 interactive Bento showcase and code generator
|-- kinetix-core.js            standalone <kinetix-core> Web Component and Canvas engine
|-- llms.txt                   concise integration guide for AI coding agents
|-- docs/
|   `-- demo.gif               demo shown in this README
|-- .github/workflows/pages.yml
`-- LICENSE
```

## Deploy to GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the site automatically. In your repository go to Settings, then Pages, and set Source to "GitHub Actions". Pushing to `main` deploys the site.

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
