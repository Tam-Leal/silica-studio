# Tactile

Zero-MP3 synthesized UI sound engine and haptic transient visualizers for modern web apps, command palettes, switches, and AI interfaces. Built 100% on the native Web Audio API and 2D HTML5 Canvas. Click any card to hear the synthesized sound and trigger the physical transient wave.

## Features

- 9 distinct synthesized UI sound & haptic presets (`click`, `toggle`, `chime`, `ai`, `typing`, `whoosh`, `pulse`, `error`, `dial`)
- 100% procedural Web Audio API synthesis: **0 KB of MP3/WAV files**, instant 0ms latency
- Declarative 1-attribute integration: add `data-tactile="click"` (or `toggle`, `chime`, `ai`, etc.) to any HTML `<button>` or element
- 3 acoustic profiles (`crisp`, `soft`, `cyber`) to match your brand aesthetic
- Interactive `<tactile-core>` Web Component pad with rotary cursor detent ticks (`dial`) and mechanical transient curves
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone` Web Audio synth, `React`, or `Agent Prompt`)

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Click any card (or hover around the `dial` wheel) to hear the synthesized UI sounds.

## Use it in your project

Copy `tactile-core.js` into your project and include it once on the page:

```html
<script src="./tactile-core.js"></script>

<!-- 1. Add synthesized UI sound to ANY HTML button or switch -->
<button data-tactile="click">Save Changes</button>
<button data-tactile="ai">Generate with AI</button>

<!-- 2. Or render the interactive haptic visual pad (280x140) -->
<tactile-core state="click" theme="pearl" width="280" height="140"></tactile-core>
```

Or trigger any UI sound programmatically in JavaScript:

```js
window.Tactile.play('chime'); // 'click' | 'toggle' | 'chime' | 'ai' | 'typing' | 'whoosh' | 'pulse' | 'error' | 'dial'
```

## Presets

| State | Title | Description |
| --- | --- | --- |
| `click` | Mechanical Micro-Switch | Crisp mechanical switch snap (1.4kHz -> 210Hz exponential drop) for primary buttons and toolbars. |
| `toggle` | Magnetic Latch Toggle | Dual-tone bi-stable magnetic latch snap (alternating up/down interval) for switches and checkboxes. |
| `chime` | Harmonic Success Chime | Glassy 3-note harmonic bell triad (`C5-G5-E6`) for completed payments, deployments, and saves. |
| `ai` | Neural Agent Complete | Ethereal 5-note polyphonic Lydian shimmer when an AI agent or LLM finishes generating. |
| `typing` | Tactile Keystroke Thock | Ultra-short organic mechanical keycap thock with subtle pitch variance for `Cmd+K` and AI streams. |
| `whoosh` | Airflow Drawer Sweep | Filtered white-noise bandpass airflow sweep for opening modals, drawers, and command palettes. |
| `pulse` | Sonar Notification Ping | Resonant glass ping with a delayed harmonic echo tap for live notifications and toast alerts. |
| `error` | Low-End Friction Thud | Damped low-frequency double thud with kinetic shake for validation errors and blocked actions. |
| `dial` | Rotary Detent Encoder | 16-step rotary detent wheel that ticks acoustically as you rotate your cursor around the dial. |

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
