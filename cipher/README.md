# Cipher

Interactive kinetic typography, rolling price odometers, and particle API key redaction for SaaS landing pages, developer portals, pricing tables, and AI interfaces. Type any live text in the header, hover to interact with the characters, and copy a ready-to-paste snippet.

## Features

- 9 distinct kinetic typography & data display engines (`scramble`, `odometer`, `redact`, `stream`, `glitch`, `flip`, `morph`, `binary`, `wave`)
- Live custom text attribute (`text="$149.00/MO"` or `text="sk-live-9f8a4c2e"`): updating the attribute dynamically triggers smooth mechanical rolls or cryptographic decryption
- Automatic Level-of-Detail (Auto-LOD): renders full kinetic typography inside Bento cards (`240x120`) and switches to compact hex-glyph indicators at inline badge sizes (`18px`)
- Interactive cursor physics (hover over `redact` to part the particle veil and inspect the secret, hover over `wave` for magnetic character lift, hover over `scramble` to re-encrypt locally)
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone`, `React`, or `Agent Prompt`)

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Type custom text in the top bar or hover over any card to interact.

## Use it in your project

Copy `cipher-core.js` into your project and include it once on the page:

```html
<script src="./cipher-core.js"></script>

<!-- Rolling SaaS pricing odometer -->
<cipher-core state="odometer" theme="pearl" text="$149.00/MO" width="280" height="140"></cipher-core>

<!-- Classified API key with particle privacy veil -->
<cipher-core state="redact" theme="emerald" text="sk-live-9f8a4c2e" width="280" height="140"></cipher-core>
```

## Modes

| State | Title | Description |
| --- | --- | --- |
| `scramble` | Cryptographic Glyph Scramble | Matrix/terminal character decryption that locks glyphs left-to-right and scrambles locally under your cursor. |
| `odometer` | Rolling Price & KPI Odometer | Mechanical rolling digit drums with cubic spring inertia for SaaS pricing toggles and live counters. |
| `redact` | API Key Particle Redaction | Classified secret shield covered by a shimmering particle veil that parts dynamically around your cursor. |
| `stream` | LLM Token Chunk Emitter | AI token generation visualizer with semantic bounding highlights and a glowing block cursor. |
| `glitch` | Scanline Cyber Displacement | Precision horizontal micro-sliced scanline displacement that intensifies on cursor hover. |
| `flip` | Split-Flap Status Board | Mechanical Solari split-flap departure board cards flipping through characters with center hinges. |
| `morph` | Kinetic Headline Morph | Smooth vertical kinetic cross-fade between cycling hero headlines with a synchronized progress bar. |
| `binary` | Hexadecimal Bit-Stream Decoder | Two-row hexadecimal register that resolves live byte streams into verified ASCII characters. |
| `wave` | Magnetic Harmonic Typography | Floating kinetic characters that levitate and scale magnetically around your cursor proximity. |

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
