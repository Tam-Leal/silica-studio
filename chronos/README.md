# Chronos

Interactive AI reasoning loaders, Chain-of-Thought trees, RAG retrieval funnels, and agent execution progress visualizers for AI chats, coding assistants, and developer tools. Scrub execution progress with your cursor, switch between `running` and `done` phases, and copy a ready-to-paste snippet.

## Features

- 9 distinct AI reasoning & execution progress visualizers (`thought`, `shimmer`, `codescan`, `rag`, `context`, `toolcall`, `sandbox`, `diffusion`, `swarm`)
- Execution Phase control (`phase="running" | "fast" | "done"`): smoothly transitions from active reasoning/loading into a verified completed state
- Automatic Level-of-Detail (Auto-LOD): renders full staged reasoning visualizers inside cards (`240x120`) and switches to compact orbital reasoning spinners (and completion checkmarks) at inline chat pill sizes (`18px`)
- Interactive cursor physics (hover to scrub execution progress or move the AST code scanner beam)
- 1-click copy on every card (`Web Component`, zero-dependency `Standalone`, `React`, or `Agent Prompt`)

## Run it

Nothing to install. Everything works out of the box.

1. Double click `index.html` to open it directly in your browser.
2. Switch between `Running`, `Fast 2x`, and `Done ✓` in the top bar or hover over any card to scrub progress.

## Use it in your project

Copy `chronos-core.js` into your project and include it once on the page:

```html
<script src="./chronos-core.js"></script>

<!-- Full Chain-of-Thought reasoning drawer card (280x140) -->
<chronos-core state="thought" theme="pearl" phase="running" width="280" height="140"></chronos-core>

<!-- Inline chat "Thinking..." status pill (18x18) -->
<chronos-core state="thought" theme="indigo" phase="running" width="18" height="18"></chronos-core>
```

## Visualizers

| State | Title | Description |
| --- | --- | --- |
| `thought` | Chain-of-Thought Tree | Staged reasoning tree expanding through Parse, Retrieve, Synthesize, and Verify nodes. |
| `shimmer` | Photonic Skeleton Shimmer | Multi-line semantic response skeleton blocks with a sweeping photonic shimmer wave. |
| `codescan` | AST Codebase Laser Scanner | Live syntax indentation tree with an interactive laser scanner beam highlighting code tokens. |
| `rag` | RAG Context Funnel | Vector document shards streaming from 3 knowledge lanes into a central synthesis core. |
| `context` | 128k Context Buffer Gauge | Segmented token context window buffer filling with system prompt, RAG chunks, and output tokens. |
| `toolcall` | MCP Tool Call Handshake | Bi-directional request-response handshake loop between the AI Agent and external MCP tools. |
| `sandbox` | Sandbox Build & Verify Step | 4-stage horizontal execution pipeline advancing through Build, Lint, Test, and Deploy checkpoints. |
| `diffusion` | Latent Denoising Matrix | 2D latent noise matrix progressively converging from Gaussian static into a structured tensor pattern. |
| `swarm` | Parallel Subagent Orbit | Central coordinator node dispatching work to 4 orbiting subagents that contract into consensus. |

## License

MIT, Copyright (c) 2026 Tam-Leal. See [LICENSE](LICENSE).
