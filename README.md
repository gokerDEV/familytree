<a href="https://goker.dev">
  <img align="right" src="https://raw.githubusercontent.com/gokerDEV/familytree/main/assets/logo-animation.svg" width="44" alt="goker" />
</a>

[![License: MIT](https://img.shields.io/badge/license-MIT-111113.svg)](./LICENSE)
[![Notation: FTMD v1](https://img.shields.io/badge/notation-FTMD%20v1-111113.svg)](./docs/ftmd-v1.md)
[![AI Entry: llms.txt](https://img.shields.io/badge/AI-llms.txt-111113.svg)](./llms.txt)
[![MCP Ready](https://img.shields.io/badge/MCP-stdio%20%2B%20HTTP-111113.svg)](#mcp-server)

# familytree

Open-source **FTMD v1** (Family Tree Markdown) parser, deterministic printable SVG engine, **MCP server**, and reusable **React / shadcn / Tailwind** studio components.

> **Looking for the live hosted studio?** Use it directly at **[goker.art/familytree](https://goker.art/familytree)**.
> This repository intentionally ships **no standalone web app runner** — it is a clean, isolated library, notation spec, MCP server, and embeddable component package ready for host apps (such as `goker.art`).

---

## FTMD v1 Notation (Human & AI Friendly)

```markdown
<!-- ftmd v1 -->
# Tudor Dynasty

- Henry VII @henry7 "Henry VII" [v] (1457-1509)
  - + Elizabeth of York @elizabeth_york (1466-1503)
    - Henry VIII @henry8 "Henry VIII" [v] (1491-1547)
      - x+ Anne Boleyn @anne_boleyn (1501-1536)
        - Elizabeth I @elizabeth1 "Elizabeth I" [v] (1533-1603)
```

- Full specification: [`docs/ftmd-v1.md`](./docs/ftmd-v1.md) (v1 locked)
- Compact AI entry point: [`llms.txt`](./llms.txt)
- Reference samples & SVG templates: [`samples/`](./samples) · [`templates/`](./templates)

---

## Package Surfaces

| Entrypoint | Purpose | Runtime |
| :--- | :--- | :--- |
| `@goker/familytree/core` (`src/core/index.ts`) | Zero-DOM FTMD v1 parser, validator & deterministic SVG renderer | Browser / Bun / Node |
| `@goker/familytree/mcp` (`mcp/server.ts`) | JSON-RPC 2.0 MCP server (`stdio` + `handleMcpRequest` for HTTP routes) | Bun / Edge / Next.js API |
| `@goker/familytree/embed` (`src/embed/index.ts`) | Reusable React 19 + shadcn/Tailwind `<FamilyTreeEditor />` + host quota contract | React 19 / Tailwind 4 |

---

## MCP Server

Connect to Claude, Gemini, Antigravity, or Cursor so an AI assistant can generate validated family trees from conversation:

```bash
bun run mcp
```

- **Resource:** `ftmd://spec`
- **Tools:** `get_ftmd_spec`, `validate_family_tree`, `render_family_tree`

## Embedding in a React / shadcn / Tailwind App

```tsx
import { FamilyTreeEditor } from "@goker/familytree/embed";

export function FamilyTreePage() {
  return <FamilyTreeEditor />;
}
```

## Verification

```bash
bun install
bun run verify   # Typecheck + 99 Vitest FTMD v1 conformance, storage & MCP tests
```

---

If you love free and open source software, [support me on GitHub](https://github.com/sponsors/gokerDEV).

---
<p>
  <a href="https://goker.dev">
    <img src="https://raw.githubusercontent.com/gokerDEV/familytree/main/assets/logo.svg" height="28" alt="goker" align="right" />
  </a>
</p>
