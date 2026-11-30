# Sonix

Real-time interactive voice, audio, and acoustic visualizers for Voice AI interfaces, audio recorders, podcast players, and live call status pills. Switch between vocal cadences (`speaking`, `listening`, `beat`), connect a live microphone via the Web Audio API, customize color palettes, and copy a ready-to-paste snippet for your app.

## Features

- 9 distinct audio and voice visualizers (`waveform`, `bars`, `radial`, `cadence`, `matrix`, `sonar`, `helix`, `particles`, `spectrogram`)
- Dual engine: procedural acoustic formant simulator (`speaking`, `listening`, `beat`) out of the box + 1-line Web Audio API microphone or `<audio>` analyser binding
- Automatic Level-of-Detail (Auto-LOD): renders full studio visualizers inside player cards (`240x120`) and switches to compact active-speaker indicators at inline pill sizes (`18px` to `24px`)
- Interactive cursor physics on every visualizer (frequency band amplification, timeline playhead scrubbing, and click vocal bursts)
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone` HTML/Canvas, `React`, or `Agent Prompt`)
- Plain HTML, CSS, and vanilla JavaScript. Zero dependencies, no build step required

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Or serve the folder with any static server, for example `python -m http.server 8080`, then open http://localhost:8080/.

## Use it in your project

Copy `sonix-core.js` into your project and include it once on the page:

```html
<script src="./sonix-core.js"></script>

<!-- Voice AI player card visual (280x140) -->
<sonix-core state="waveform" theme="pearl" mode="speaking" width="280" height="140"></sonix-core>

<!-- Inline active-speaker call pill (18x18) -->
<sonix-core state="bars" theme="emerald" mode="speaking" width="18" height="18"></sonix-core>
```

To bind all `<sonix-core>` elements on the page to the user's live microphone:

```js
await window.Sonix.enableMic();
```

## Visualizers

| State | Title | Description |
| --- | --- | --- |
| `waveform` | Liquid Speech Ribbon | Multi-layered harmonic voice waves that morph smoothly with vocal cadence and cursor focus. |
| `bars` | Studio Spectrum Bars | Precision 24-band frequency equalizer with floating peak-hold caps and floor reflection. |
| `radial` | Radial Voice Halo | Circular 360-degree polar frequency analyzer that expands with vocal energy and syllable bursts. |
| `cadence` | Live Recorder Timeline | Scrolling voice-memo timeline with live playhead and interactive cursor scrubbing. |
| `matrix` | LED Decibel Matrix | Quantized dot-matrix VU meter with peak headroom cells and real-time harmonic response. |
| `sonar` | Acoustic Voice Ripples | Concentric spatial audio rings radiating from a vocal core with frequency contour modulation. |
| `helix` | Stereo Phase Helix | Intertwined Left/Right stereo phase strands oscillating with vocal pitch and harmonic separation. |
| `particles` | Harmonic Vocal Swarm | Acoustic cymatic particle field that dances, clusters, and deflects around vocal frequencies. |
| `spectrogram` | 3D Frequency Waterfall | Isometric frequency ridge lines flowing forward in real time as vocal formants shift. |

## Themes and options

Pass any of these attributes to `<sonix-core>`:

| Attribute | Default | Description |
| --- | --- | --- |
| `state` | `waveform` | Any of the 9 visualizers listed above. |
| `theme` | `pearl` | Color palette: `pearl`, `indigo`, `emerald`, `amber`, `cyan`, or `crimson`. |
| `mode` | `speaking` | Acoustic profile: `speaking` (vocal cadence), `listening` (ambient floor), or `beat` (rhythmic). |
| `width` | `240` | Width in pixels (for example `280` for player cards or `18` for inline voice pills). |
| `height` | `120` | Height in pixels (for example `140` for player cards or `18` for inline voice pills). |
| `speed` | `1.0` | Animation speed multiplier. |
| `paused` | `false` | Set to `true` to freeze the visualizer. |

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
