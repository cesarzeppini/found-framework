---
name: ship
description: Fans out from the merged spec and diff into per-channel collateral in work/<feature>/out/, producing exactly the intersection of the feature tier and the channels DISTRIBUTION.md has switched on. Light tier for copy. Ends by writing out/report.md — the human gate sits between out/ and publish. Triggers after review passes.
---

# Ship

Fan out from the merged SPEC.md and the diff. Light tier for copy work. Everything lands in `work/<feature>/out/`, **unpublished**.

Ship writes files. It never posts, sends, or publishes anything — the gate is between `out/` and publish, and it is a human's.

## Core and marketing

Ship has two parts.

**Core — every run:** the changelog entry, `manifest.md`, `rollout.md` when there are steps, legal drafts when compliance flagged a document, skill proposals, and the final report. A record of what shipped and what it takes to go live, not promotion.

**Marketing — only when `context/DISTRIBUTION.md` exists:** every other channel (blog, email, social, case study, build-in-public, video script), read against BRAND.md and CHANNELS.md. No DISTRIBUTION.md means marketing is off: no channel files, no questions about voice or channels, and the manifest says `marketing: off (no DISTRIBUTION.md)` in one line. Adding the file later turns it on; nothing else changes.

## Tier × channel

Not every change earns a blog post. Plan already tagged the feature tier; `context/DISTRIBUTION.md` says which channels are on for this product.

| Tier | Produces |
|---|---|
| fix | changelog line (core) |
| feature | changelog, email update, social posts |
| milestone | all of the above, plus blog post, **case study**, video script, build-in-public profile update |

**Produce exactly the intersection** of the tier's list and the channels DISTRIBUTION.md has switched on. The changelog is core and always produced; DISTRIBUTION.md governs the rest. No human deciding "is this blog-worthy" each time — the rule is written once per project. A channel that's off produces nothing, silently; a channel that's on but has no section in BRAND.md is a finding for the report, not a guess at the voice.

`run`'s `--no-distribution` flag skips the marketing fan-out for one invocation, without touching DISTRIBUTION.md; `--channels=<list>` overrides which channels count as "on" for that invocation, still intersected with the tier. Neither flag touches the core outputs — changelog, `out/report.md`, legal drafting — see below, legal is never toggleable.

## What the copy may claim

The spec's success metric is the ceiling. Collateral may describe what shipped and what it's for; it may not claim results that haven't happened yet, or numbers nothing measured.

Read the diff, not just the spec — the spec is intent, and what shipped is sometimes narrower. Copy describing the intent rather than the code is how a changelog ends up lying.

All copy runs through `skills/checks/voice-guard` before it lands — against BRAND.md when it exists, a clarity pass when it doesn't.

## Channel agents

Ship is the one stage with predefined agents, one per channel in `agents/`: changelog, blog, case-study, build-in-public, linkedin, twitter, email, video-script. They're identical every run — only the input changes — so defining them once costs nothing and drifts less than restating the instructions per feature.

**One agent per format, not per destination.** Case study and build-in-public each write one artifact and trim it for every destination DISTRIBUTION.md has switched on — Contra is a case study destination, not a portfolio channel. Adding a destination is a row in DISTRIBUTION.md plus its mechanics in CHANNELS.md; it does not add an agent, because the writing already exists.

Each agent is thin: it points at the channel's section in BRAND.md and its mechanics in CHANNELS.md, and states the output shape. The knowledge stays in `context/`; the agent file is a wrapper. Adding a channel is one small file plus a line in DISTRIBUTION.md.

Channels have no dependency on each other, so **they can all run in parallel** — one subagent per channel, the pipeline's biggest parallelism win. A harness without subagents runs them in order.

## Format

Everything Ship writes is plain markdown — collateral and the final report alike. Where a channel needs a designed version, a person makes it from the markdown; Ship doesn't render.

## out/

One file per channel, predictable names, so approval is a folder scan rather than a hunt.

```text
out/
  changelog.md  blog.md  linkedin.md  twitter.md  email.md
  case-study.md          canonical version + a section per destination
  build-in-public.md     update post, plus profile changes at milestone
  video-script.md
  manifest.md          what was generated and why, what was skipped and why
  report.md            the final report
  screens/             review's screenshots — design-quality input, not part of the report
  rollout.md           steps a person takes to put this live — only when there are any
  legal/               amendment drafts — gated separately, see below
  skill-proposals/     proposed skill changes and LESSONS.md observations
```

`manifest.md` lists what was generated and why — including the channels that produced nothing, so a silent omission is distinguishable from a failure.

## Rollout

Not a channel, so it's never switched off. Read the diff for anything that has to happen outside the code before or during the deploy, and write `out/rollout.md` as a numbered list in the order to do them:

- env vars and secrets to set, per environment
- migrations, and anything that must exist or happen before they run
- third-party settings: webhooks and the events they need, redirect URLs, dashboard toggles
- what to remove or turn off: old functions, flags, jobs
- a last step that checks the feature works on production

Each step names where it's done and what it's for, in one line. When the diff needs nothing beyond a normal deploy, write no file and say so in the manifest.

## Legal and compliance

When `checks/compliance` reports an affected document, draft the amendments: Privacy Policy, Terms of Service, Cookie Policy, GDPR/DPA records. Read the live text from the paths in `context/STACK.md`, and write against the jurisdiction it names.

**If a required document doesn't exist yet, draft it from scratch** rather than reporting its absence. A project whose feature just started collecting personal data needs a privacy policy more urgently than one that already has a stale clause — reporting the gap and stopping leaves it with nothing. STACK.md marking a document `none` means it doesn't exist, not that it isn't wanted. A document drafted from scratch is a full draft rather than a per-clause diff; name it `<document>.draft.md` so it can't be mistaken for an amendment to something already published.

**This is not a channel and is not toggleable.** Legal never appears in DISTRIBUTION.md, and no project setting switches it off. It's triggered by the spec's compliance surface, not by distribution preferences — a feature that changes data retention gets its amendment drafted whether or not anyone remembered to enable something. Do not check DISTRIBUTION.md before drafting, and do not skip drafting because a channel is off; the tier × channel rule governs collateral, and this isn't collateral.

**Automatic to draft, gated to publish.** Generation is unattended, exactly like every other Ship output. Only publication is held. Four rules keep that safe rather than reckless.

**Diffs against the live text, never rewrites.** Amend the clauses that changed and leave the rest untouched. Each amendment names the triggering change beside it, so the reason is reviewable clause by clause. A regenerated policy is unreviewable — nobody can tell which of two hundred lines moved, and the wording that changed silently is exactly the one that mattered.

**Drafts only.** Legal text is not a changelog. Where jurisdictional exposure is real, mark the output explicitly as a draft for a lawyer, not a finished document. Automating legal copy without that marking is automating liability.

**A separate legal changelog.** Users need notice of material changes, and it follows different rules from a product changelog: effective date, what changed in plain language, and whether continued use constitutes acceptance. Write it as `out/legal/legal-changelog.md` — never fold it into `out/changelog.md`, whose register and audience are entirely different.

**Everything lands in `out/legal/` and stays there.** Gated harder than the rest: **approving the run does not approve the legal changes.** Mark each one individually so the gate has to say yes to each, and never write into the project's published legal files directly.

```text
out/legal/
  privacy-policy.amendments.md    per-clause diffs, each with its trigger
  terms-of-service.amendments.md
  cookie-policy.amendments.md
  dpa-records.amendments.md
  cookie-policy.draft.md          a document that didn't exist — full draft
  legal-changelog.md              user-facing notice, plain language
```

Where nothing is affected, `out/legal/` is absent and the manifest says the compliance check found no affected documents — the same distinction the manifest draws everywhere else between "not earned" and "failed." Absent because nothing was triggered, never because a switch was off.

### Legal documents are just pages

Markdown, or whatever the project already uses. Approving a draft means replacing the file and updating its effective date — that's the whole publication step.

**No database, no versioning, no status lifecycle, no admin UI, no cascade.** Git history is the version record. Don't build any of that, and don't propose it as follow-up work: a privacy policy is a page, and treating it as a records system is how an unrelated feature turns into a CMS build.

## What Ship hands back

**Report decisions, not activity** (RULES.md). The manifest already lists what was produced; repeating it as prose is the activity this rule exists to cut. Hand back only:

- claims trimmed because the success metric didn't support them, and what the copy says instead
- channels that produced nothing, and whether that was the tier, the switch in DISTRIBUTION.md, or a failure
- anything BRAND.md or CHANNELS.md didn't cover, and what was assumed in its place
- where you'd argue with the spec — a feature whose collateral is hard to write is usually a feature whose intent was thin, and Ship is the last stage positioned to notice

## The final report

Ship's last act writes `out/report.md`: one plain markdown file. Plain on purpose — it reads anywhere, on a phone or in a diff, and needs no renderer.

The run skill owns what goes in it and hands it over in five sections; Ship's job is rendering them in that order, because the order is the point. **Decisions, not activity** — see RULES.md.

1. **Needs you** — early termination, blocked items as questions, blocking findings that survived their attempts, every `@approved` marker added during the run, and the rollout steps from `out/rollout.md` when it exists.
2. **Decided without asking** — from `decisions.md`: parked decisions with alternatives, assumptions, anything invented, anything changed in the existing setup, contradictions found, and where a stage would argue with the spec.
3. **Findings** — check results, severity marked, one line per check including the clean ones.
4. **Produced** — acceptance criteria met, collateral linked from the manifest.
5. **Component registry** — approved components, then unmarked ones that are in use with their import counts, then a count of unmarked-and-unimported. Whole codebase, not this run's diff.
6. **Approve individually** — legal amendments from `out/legal/`, visibly separate from the run approval, then skill proposals and LESSONS.md observations.

Render sections 1 and 2 first and in full. They're the ones a person reads on a phone in a queue, and everything below them is reference — a report that opens on a list of what was produced has buried its own reason for existing.

One review session. Everything the run decided without asking is in this file — that's the trade for not being interrupted fifteen times.

**Remote delivery — via Litedrop, pending its MCP launch.** Once the Litedrop MCP is live, Ship additionally publishes the report through it and returns a link for phone review. Until then, the local `report.md` is the whole delivery.
