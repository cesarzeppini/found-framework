# Context templates

One template per context file. The project-setup interview reads these to create a project's real `context/`.

The framework repo has no `context/` of its own — context always belongs to a project.

## Markers

Every section carries one:

| Marker | Meaning |
|---|---|
| `[derive]` | Read it out of the codebase, the database, or the live site. Asking would be theatre. |
| `[ask]` | Cannot be derived. Ask the human — these are the interview. |
| `[derive → confirm]` | Derive a draft, then show it for correction. Faster to strike a wrong line than to dictate a right one. |

Delete the markers and the guidance lines when writing a project's real file. What's left is the file.

## Core and marketing

**Core — needed to run the pipeline:** COMPANY.md, PRODUCT.md, STACK.md. Add DESIGN.md and tokens.css once the product has UI. GLOSSARY.md is optional and grows as terms appear.

**Marketing — optional:** BRAND.md, CHANNELS.md, DISTRIBUTION.md. Only for projects that want collateral (blog, social, email, case studies). Without DISTRIBUTION.md, Ship writes the core outputs only — changelog, report, rollout, legal — and the setup interview doesn't ask about voice or channels. Add the three files later to turn marketing on.

## Company and project

**Company-level** — COMPANY.md, and BRAND.md and CHANNELS.md if marketing is on. Written once and shared across that company's projects.

**Project-level** — PRODUCT.md, DESIGN.md, tokens.css, STACK.md, GLOSSARY.md, and DISTRIBUTION.md if marketing is on. Per product.

"Company" means *that project's company*. A client's COMPANY.md describes the client, not you.

## Decisions live outside context/

`GLOSSARY.md` is the domain vocabulary; the decisions behind it are architecture decision records in the project repo's `docs/adr/`, not a context file — see [`../ADR-FORMAT.md`](../ADR-FORMAT.md) for the format and when one is warranted. `docs/adr/` is created lazily, the first time a decision needs it.

## Boundary

BRAND.md and DESIGN.md both sound like "brand". Line one of each states the boundary and it is not decoration:

- **BRAND.md** — everything written and strategic.
- **DESIGN.md** — everything visual.

## What reads what

Two files are consumed by scripts, so their structure is load-bearing:

- `BRAND.md` (marketing, optional) — the **banned words table** is parsed by `scripts/prose-lint.mjs`. It needs a heading containing "banned" followed by a `| word | why | use instead |` table.
- `STACK.md` — the **`components:`** key is read by `design-system-guard`, which builds its approved list from `@approved` markers in those files. `tokens.css` is parsed for the token allowlist.
