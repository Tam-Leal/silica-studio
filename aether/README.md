# Aether

Interactive ambient Hero backgrounds, liquid mesh auroras, 3D perspective horizon grids, and volumetric spotlight beams for SaaS landing pages, login screens, and Bento cards. Built on plain 2D HTML5 Canvas with zero dependencies (0 KB Three.js).

## Features

- 9 distinct interactive ambient backgrounds (`aurora`, `horizon`, `spotlight`, `starfield`, `topography`, `vortex`, `matrix`, `caustics`, `nebula`)
- Ambient Intensity control (`intensity="subtle" | "balanced" | "vivid"`): tune background contrast so foreground Hero typography stays crisp and readable
- Smooth cursor parallax & click physics on every background
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone`, `React`, or `Agent Prompt`)

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Hover across any card or open the `</>` modal to preview the background behind a live SaaS Hero section.

## Use it in your project

Copy `aether-core.js` into your project and include it once on the page:

```html
<script src="./aether-core.js"></script>

<!-- Full-bleed Hero section ambient background -->
<section style="position:relative;overflow:hidden;min-height:420px;">
  <aether-core state="aurora" theme="indigo" intensity="balanced" width="100%" height="100%" style="position:absolute;inset:0;z-index:0;"></aether-core>
  <div style="position:relative;z-index:1;">
    <h1>Deploy AI at Edge Speed</h1>
  </div>
</section>
```

## Backgrounds

| State | Title | Description |
| --- | --- | --- |
| `aurora` | Liquid Mesh Aurora | Flowing multi-lobe organic gradient ribbons and luminous silk bands that bend around your cursor. |
| `horizon` | 3D Perspective Horizon Grid | Forward-scrolling 3D perspective floor grid with a glowing horizon line and cursor tilt parallax. |
| `spotlight` | Volumetric God-Ray Beam | Cinematic volumetric light cone casting floating atmospheric dust motes that follows your cursor. |
| `starfield` | Deep-Space Warp Parallax | Multi-depth parallax starfield with warp streaks that steer toward your cursor and accelerate on click. |
| `topography` | Iso-Contour Topography | Organic topographic elevation contour rings that morph and track smoothly around your cursor. |
| `vortex` | Orbital Singularity Vortex | Spiraling logarithmic filaments orbiting a central event-horizon core that follows your cursor. |
| `matrix` | Photonic Rain Cascade | Refined vertical photon trails descending at multi-depth speeds with glowing leading tips. |
| `caustics` | Refractive Wave Caustics | Intersecting harmonic wave lattice that ripples outward from your cursor like optical water caustics. |
| `nebula` | Cosmic Constellation Veil | Volumetric nebula halo paired with drifting constellation stars that link dynamically to your cursor. |

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
