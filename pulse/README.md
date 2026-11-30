# Pulse

Real-time telemetry micro-charts, live sparklines, phosphor ECG server heartbeats, SLA uptime bars, and latency percentile heatmaps for status pages, API dashboards, and AI hardware monitors. Switch system load profiles (`nominal`, `surge`, `anomaly`), inject traffic spikes, hover for interactive crosshairs, and copy a ready-to-paste snippet.

## Features

- 9 distinct real-time telemetry micro-charts (`sparkline`, `heartbeat`, `uptime`, `gauge`, `heatmap`, `band`, `scatter`, `ring`, `histogram`)
- Live stream API: push real-time data points via `element.pushValue(0.84)` or simulate load states (`load="nominal" | "surge" | "anomaly"`)
- Automatic Level-of-Detail (Auto-LOD): renders full telemetry charts inside Bento cards (`240x120`) and switches to compact live sparkline pills at inline badge sizes (`18px`)
- Interactive cursor physics (hover crosshair readout on `sparkline`, SLA ceiling line on `scatter`, throttle needle on `gauge`, and click to inject a spike)
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone`, `React`, or `Agent Prompt`)

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Click `⚡ Spike` or switch between `Nominal`, `Surge`, and `Anomaly` in the top bar.

## Use it in your project

Copy `pulse-core.js` into your project and include it once on the page:

```html
<script src="./pulse-core.js"></script>

<!-- Telemetry dashboard card (280x140) -->
<pulse-core state="sparkline" theme="pearl" load="nominal" width="280" height="140"></pulse-core>

<!-- Inline status bar metric pill (18x18) -->
<pulse-core state="heartbeat" theme="emerald" load="nominal" width="18" height="18"></pulse-core>
```

## Micro-Charts

| State | Title | Description |
| --- | --- | --- |
| `sparkline` | Live Area Sparkline | Rolling time-series area sparkline with a glowing leading beacon and interactive hover crosshair. |
| `heartbeat` | Server ECG Heartbeat | Phosphor electrocardiogram monitor with P-Q-R-S-T pulse spikes and trailing sweep decay. |
| `uptime` | 90-Day SLA Uptime Bars | 28 vertical SLA status bars with real-time response ripples and individual bar hover inspection. |
| `gauge` | Radial Velocity Tachometer | 240-degree radial arc gauge with damped needle physics and interactive cursor throttle control. |
| `heatmap` | Latency Percentile Heatmap | Rolling time-series density matrix visualizing p50, p95, and p99 latency buckets shifting in real time. |
| `band` | Dual-Stream I/O Envelope | Mirrored upper/lower ingress and egress bandwidth streams around a zero baseline. |
| `scatter` | Outlier Threshold Scatter | Live request scatter plot with an interactive SLA ceiling line that flags points breaching the threshold. |
| `ring` | Multi-Core Quota Rings | Concentric progress rings tracking CPU, RAM, and GPU VRAM utilization simultaneously. |
| `histogram` | Latency Distribution Bell | 18-bucket bell distribution histogram whose median peak shifts dynamically with your cursor. |

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
