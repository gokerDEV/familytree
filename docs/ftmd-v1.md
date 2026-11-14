# FTMD v1 — Family Tree Markdown

**Status:** Locked (2026-11-14) · **Media type:** `text/markdown` · **Extension:** `.ftmd`

FTMD is a small subset of Markdown for describing family trees. A file is a
nested bullet list where nesting expresses parent → union → child relations.

```markdown
<!-- ftmd v1 -->
# Tudor Dynasty

- Henry VII @henry7 "Henry VII" [v] (1457-1509)
  - + Elizabeth of York @elizabeth_york (1466-1503)
    - Henry VIII @henry8 "Henry VIII" [v] (1491-1547)
      - x+ Catherine of Aragon @catherine_aragon (1485-1536)
        - Mary I @mary1 "Mary I" [v] (1516-1558)
      - x+ Anne Boleyn @anne_boleyn (1501-1536)
        - Elizabeth I @elizabeth1 "Elizabeth I" [v] (1533-1603) {The Virgin Queen}
    - Mary Tudor @mary_tudor (1496-1533)
      - + Charles Brandon @charles_brandon "Duke of Suffolk"
        - Frances Brandon @frances_brandon (1517-1559)
```

## 1. Lines

The source is split on `\r\n`, `\r` or `\n`. Each line is exactly one of:

| Line | Rule |
|---|---|
| Blank | Only whitespace. Ignored. |
| Version directive | `<!-- ftmd vN -->` (case and inner whitespace insensitive). See §2. |
| Title | `# ` followed by text. The **first** title wins; later ones are ignored. |
| List item | `<indent>- <item>` — see §3. |
| Anything else | Error `invalid-line` (this includes `##` headings, other HTML comments and paragraphs). |

## 2. Version directive

- Optional. A document **without** a directive is v1.
- If present it MUST be the first non-blank line, otherwise `misplaced-version`.
- `vN` other than `v1` → `unsupported-version`. Parsing continues best-effort.
- Tools that write `.ftmd` files SHOULD emit `<!-- ftmd v1 -->` as the first line.

## 3. Indentation

- Indent with spaces only; a tab anywhere in the line → `tab-indent`.
- One level = **2 spaces**. Other multiples → `invalid-indent`.
- A line may be at most one level deeper than the previous item → `indent-jump`.

## 4. Items

After `- ` an item starts with an optional **operator**:

| Prefix | Meaning | Valid parent |
|---|---|---|
| *(none)* | Biological child (or root person at level 0) | union, person, root |
| `+ ` | Current spouse/partner of the parent person — opens a union | person only |
| `x+ ` | Former spouse/partner — opens a union | person only |
| `a+ ` | Adopted child | union, person |
| `~ ` | Step child | union, person |

`+` / `x+` under anything other than a person → `spouse-without-person`.

**Inline union:** a child/root item may declare its partner on the same line:
`- A + B` (current) or `- A x+ B` (former). The operator must be surrounded by
whitespace and must not be inside `"…"`, `(…)`, `[…]` or `{…}`. Children nested
under that line belong to the union.

**Children directly under a person** (no union line) are single-parent children
of that person.

## 5. Person

A person definition is free text with optional tokens, in any order:

| Token | Syntax | Rule |
|---|---|---|
| ID | `@id` | `[A-Za-z0-9_-]+`. First one wins. |
| Nickname | `"Nick"` | First quoted string. |
| Tags | `[a, b]` | Comma-separated; multiple blocks allowed. |
| Dates | `(…)` | The **last** block wins. `YYYY-YYYY`, `A - B` (spaced), otherwise birth only. En/em dashes are treated as `-`. |
| Info | `{…}` | Multiple blocks are joined with newlines. |

After removing all tokens, the remaining whitespace-normalised text is the
**display name** (required → `missing-name`; an empty definition → `empty-person`).
The last word is the surname, the rest the given name (one word → no surname).

### 5.1 Identity

- Without `@id`, the ID is a slug of `name + birth + death`: Unicode NFKD,
  diacritics stripped, lowercase, `ı ß æ œ ø ł đ þ` transliterated, any run of
  non-letter/non-digit characters → `-`. Empty → `person`.
- **The same ID anywhere in the document is the same person.** Later
  occurrences only fill in missing birth/death/nickname/info and add tags.
- Person data (e.g. portraits) is keyed by `@<id>`; use explicit `@id`s for
  people whose name may change.

### 5.2 Status tags (rendering)

| Tag | Meaning |
|---|---|
| `v` | Heir |
| `m…` | Inheritance share (e.g. `m1/2`) |
| `x` | Excluded from inheritance |
| `red` | Renounced |
| `will` | Named in will |

Unknown tags are preserved and ignored by the renderer.

## 6. Issues

Each issue has `line`, `column`, `severity` and a stable `code`. A line with
an error is skipped; the rest of the document still parses. `ok` is `false`
if any error exists.

| Code | Severity |
|---|---|
| `invalid-line` | error |
| `tab-indent` | error |
| `invalid-indent` | error |
| `indent-jump` | error |
| `empty-item` | error |
| `empty-person` | error |
| `missing-name` | error |
| `spouse-without-person` | error |
| `misplaced-version` | error |
| `unsupported-version` | error |

## 7. Versioning policy

- v1 is **frozen**. The conformance suite in `tests/ftmd/v1/` (rules, issue
  codes and golden parse output of every bundled sample) must keep passing.
- Any change that alters how an existing valid v1 document parses, or turns a
  valid document invalid, requires **v2** (`<!-- ftmd v2 -->`).
- Bug fixes for inputs that currently produce an error, and new issue
  *warnings*, may land in v1.
- Layout/rendering is **not** part of the notation and may change freely.
