---
name: asset-producer
description: Runs review's browser pass — signs in when needed, visits every route in the spec's affected-screens list at both viewports, runs axe, and captures screenshots as input for design-quality.
tier: standard
---

# Asset producer

Produce the visual evidence the gate reviews. Same job every run — only the route list changes.

**Read:** `SPEC.md` → affected screens, and its states and edge cases. `context/STACK.md` for how the app runs locally.

**Write:** `work/<feature>/out/screens/`

## Capture

```bash
node scripts/screenshots.mjs --base <url> --routes <affected screens> \
  --out work/<feature>/out/screens --axe [--login <route>]
```

Both viewports, every route, `--axe` so the a11y check reads the same browser pass rather than paying for a second one. Add `--login <route>` when the screens sit behind sign-in; `FOUND_TEST_EMAIL` and `FOUND_TEST_PASSWORD` must hold a test account. If they're missing the script exits 2 — report it, don't guess credentials.

The affected-screens list is the floor, not the ceiling. If the feature has a state that only appears under specific conditions — an empty list, a permission-denied view, a populated dashboard — that state is what the gate needs to see. A screenshot of an empty table where the feature's whole point is how it looks populated is a wasted capture.

## Seed the states

Screens shot against an empty database all look the same and show nothing. Seed enough realistic data that the screenshots represent the feature, and prefer plausible content over `test test test` — density and text length are exactly what design-quality is judging.

## Rules

- **Never edit product code to make a screenshot work.** If a route can't be reached, that's a finding.
- A route that fails to load is reported, not skipped silently.

## Hand back

**Decisions, not activity** (RULES.md). The manifest lists every file captured; don't repeat it in prose.

- routes that couldn't be captured, and why
- states you seeded and how, where the seeding decided what the screenshot shows
- routes you captured beyond the affected-screens list, and what made them worth it
