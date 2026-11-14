# Family Tree

Write a family tree as a nested Markdown list (**FTMD**) and get a printable SVG
instantly. Everything — notation, settings and portraits — stays in your
browser (IndexedDB). Nothing is uploaded.

```markdown
<!-- ftmd v1 -->
# The Duck Family

- Fergus McDuck @fergus_mcduck
  - + Downy O'Drake @downy_odrake
    - Scrooge McDuck @scrooge_mcduck "Scrooge" [v] (1867-1967)
```

- Notation spec: [docs/ftmd-v1.md](docs/ftmd-v1.md) (v1 is locked)
- Samples: [`public/samples`](public/samples)

## Features

- Live SVG preview with pan/zoom (`+`, `-`, `0`), print-ready mm sizing
- Spouses, former spouses, adopted and step children, heirs / inheritance tags
- Card templates with per-person portraits (crop to 4×6 cm)
- Export / import a project file (`.familytree.json`: notation + portraits + settings)
- Download as SVG or `.ftmd`

## Development

Requires [Bun](https://bun.sh) 1.3+.

```bash
bun install
bun dev            # http://localhost:3000
bun run lint       # biome
bun run typecheck
bun run test       # vitest (FTMD v1 conformance + storage)
bun run build
```

Updating render snapshots after an intentional layout change:
`bun run test -u` — the `__golden__` parse snapshots must **not** change
(that would break FTMD v1; see the versioning policy in the spec).

## Storage

Data lives in the IndexedDB database `familytree` (stores `settings`,
`sources`, `dataMaps`). Data from older versions that used `localStorage` is
migrated automatically on first load. If IndexedDB is unavailable the app runs
in memory and warns the user.

## Deployment

Deployed on Vercel (static). Security headers are configured in
[`next.config.ts`](next.config.ts). Set `NEXT_PUBLIC_SITE_URL` for a custom
domain (see `.env.example`).
