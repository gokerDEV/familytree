<a href="https://goker.dev">
  <img align="right" src="https://raw.githubusercontent.com/gokerDEV/familytree/main/assets/logo-animation.svg" width="44" alt="goker" />
</a>

[![License: MIT](https://img.shields.io/badge/license-MIT-111113.svg)](./LICENSE)
[![Notation: FTMD v1](https://img.shields.io/badge/notation-FTMD%20v1-111113.svg)](./docs/ftmd-v1.md)
[![MCP Ready](https://img.shields.io/badge/MCP-stdio%20%2B%20HTTP-111113.svg)](#mcp-server)

# familytree

Write a family tree as a nested Markdown list (**FTMD v1**) and get a deterministic, printable SVG instantly — usable as a **standalone offline-first app**, a **reusable TypeScript core + React embed for `goker.art`**, and an **MCP server** so AI assistants can generate clear family trees on demand.

```markdown
<!-- ftmd v1 -->
# Tudor Dynasty

- Henry VII @henry7 "Henry VII" [v] (1457-1509)
  - + Elizabeth of York @elizabeth_york (1466-1503)
    - Henry VIII @henry8 "Henry VIII" [v] (1491-1547)
      - x+ Anne Boleyn @anne_boleyn (1501-1536)
        - Elizabeth I @elizabeth1 "Elizabeth I" [v] (1533-1603)
```

- Notation specification: [`docs/ftmd-v1.md`](./docs/ftmd-v1.md) (FTMD v1 locked)
- Built-in samples: [`public/samples`](./public/samples)

---

## Isolated Architecture (3 Reusable Surfaces)

| Entrypoint | Purpose | Runtime |
| :--- | :--- | :--- |
| `@goker/familytree/core` (`src/core/index.ts`) | Zero-DOM FTMD v1 parser, validator & deterministic SVG renderer | Browser / Bun / Node |
| `@goker/familytree/mcp` (`mcp/server.ts`) | JSON-RPC 2.0 MCP server (`stdio` + `handleMcpRequest` for HTTP routes) | Bun / Edge / Next.js API |
| `@goker/familytree/embed` (`src/embed/index.ts`) | Embeddable React studio & quota host contract for `goker.art` | React 19 / Next.js 16 |

---

## MCP Server

Ask any MCP-compatible AI assistant *"Build the Tudor dynasty family tree"* or describe your own family conversationally:

```bash
bun run mcp
```

Exposed MCP capabilities:
- **Resource:** `ftmd://spec` — compact FTMD v1 grammar & examples
- **Tool:** `get_ftmd_spec` — returns the notation spec for zero-error generation
- **Tool:** `validate_family_tree({ ftmd })` — parses & reports structure counts and line-level issues
- **Tool:** `render_family_tree({ ftmd, title?, connectorShape? })` — outputs normalized FTMD + printable SVG

---

## Features & Privacy

- Live SVG preview with pan/zoom (`+`, `-`, `0`) and print-ready mm sizing
- Spouses, former spouses, adopted/step children, and custom tags
- Card templates with local 4×6 cm portrait cropping
- Everything stays local in browser **IndexedDB** (`familytree`) — nothing is uploaded
- Export/import `.familytree.json`, `.ftmd`, or printable `.svg`

## Development

Requires [Bun](https://bun.sh) 1.3+.

```bash
bun install
bun dev            # http://localhost:3000
bun run typecheck
bun run test       # Vitest FTMD v1 golden conformance + storage
bun run test:mcp   # MCP server contract tests
bun run build
```

---

If you love free and open source software, [support me on GitHub](https://github.com/sponsors/gokerDEV).

---
<p>
  <a href="https://goker.dev">
    <img src="https://raw.githubusercontent.com/gokerDEV/familytree/main/assets/logo.svg" height="28" alt="goker" align="right" />
  </a>
</p>
