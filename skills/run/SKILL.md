---
name: run
description: The orchestrator. Given an approved SPEC.md, executes plan → build → review → ship in order, unattended, and ends by assembling the final report. Enforces the two-stop model, park-don't-ask, the effort ceiling as the only mid-run halt, and terminate-into-the-report on any blocking failure. Triggers when a human approves a spec or asks to run the pipeline on one.
argument-hint: [feature] [--pause-after-plan] [--restart] [--no-screenshots] [--no-distribution] [--channels=<ch1,ch2,...>]
---

# Run

Given an approved `work/<feature>/SPEC.md`, execute the pipeline end to end:

```text
2 PLAN  →  3 BUILD [0 prep → slice → slice → …]  →  4 REVIEW  →  5 SHIP  →  ⟨gate⟩
```

Without this skill there is no loop — just five skills a human prompts one by one.

## Invocation with no feature named

`/run` with no feature argument prints this section — the flags below and what each does — instead of starting a run. Use it to check what's available before committing to a run; the `argument-hint` in this file's frontmatter surfaces the same list in autocomplete.

## Flags

Per-invocation overrides, not project settings — they change nothing in `context/` and apply to this run only. Default (no flags) is the full pipeline described below, unchanged.

- **`--pause-after-plan`** — Stops once tasks.md is written, for a human to read or edit the slices before any code. An opt-in third stop, for features where the slicing is the risky part. The run hands back the slice count, tier, effort ceiling and anything parked so far, logs `paused after plan`, and waits. `/run <feature>` again resumes at build.
- **`--restart`** — Ignores an existing decisions log and starts from plan. The old log is renamed, not deleted. See "Resuming" below.
- **`--no-screenshots`** — Review skips writing the screenshot images, so `checks/design-quality` is skipped and says so. `checks/a11y` still runs against the same live pages (the browser pass runs `--no-images` — see [scripts/screenshots.mjs](../../scripts/screenshots.mjs)).
- **`--no-distribution`** — Ship skips the marketing channels for this run: no social posts, blog, email or case study. The core outputs — changelog, `out/report.md`, rollout, legal drafting — are unaffected; legal is never toggleable (RULES.md). Has no effect when marketing is already off (no DISTRIBUTION.md).
- **`--channels=<ch1,ch2,...>`** — Overrides `context/DISTRIBUTION.md`'s on/off switches for this run only, without editing the file. Needs DISTRIBUTION.md and BRAND.md to exist; without them the flag is ignored and the report says so, since there's no voice to write in. Still intersected with the feature tier from Plan — a fix-tier feature with `--channels=blog` still produces only a changelog line, because the tier ceiling isn't a flag.

## Preconditions

Start only when **a human has approved the spec**. An unapproved SPEC.md is not an input to this skill; if one is handed over, run the spec skill instead and stop at the approval.

Check before starting:

- SPEC.md carries `**Status:** Approved — <date>` as the first line under its title — the marker `skills/spec/steps/5-stop-and-report.md` writes once a human gives an explicit yes. Don't infer approval from the conversation instead — a remembered "sounds good" from earlier in the chat is not the marker, and a spec picked up without that chat history (a new session, a different agent) has no way to tell the two apart. If the marker is missing, stop and send the human back through spec's step 5 to actually confirm, rather than starting on a good-faith guess.
- no open question in it is marked blocking
- `context/` exists, with at least COMPANY.md, PRODUCT.md and STACK.md — the core. BRAND.md, CHANNELS.md and DISTRIBUTION.md are marketing and optional; DESIGN.md and tokens.css are needed once the product has UI

**Framework version.** STACK.md's `found:` line records the framework version the project was set up or last checked against. Compare it with this framework's version (`.claude-plugin/plugin.json`). Different: don't stop — run on the current framework, and put one line in the report's "Decided without asking": `project on Found <old>, ran on <new> — see CHANGELOG.md`, with the CHANGELOG entries in between summarised in a line or two. Updating the `found:` line is the human's call, never the run's. Missing: write nothing, and say in the report that the project has no version recorded.

A missing `context/` is not something to invent your way around. Report it and stop — every downstream judgment calibrates against those files.

## The two stops

**Spec approval at the start. The final gate at the end.** Nothing else stops — unless the run was started with `--pause-after-plan`, which adds one stop after plan, asked for by the human for this run only.

Between them the run is unattended. That is the whole point: the human trades fifteen interruptions for one review session, and the report is what makes the trade honest.

## Standing rules for the whole run

**Park, don't ask.** Ambiguous mid-run: make the reversible choice, log it in `decisions.md` with the alternative named, keep going. Irreversible or genuinely blocked items go to the report as questions.

**Blocking never waits.** A failed test, a security finding, an a11y hit — the run fixes it. RULES.md sets the retry limit and the blocking severity threshold for every stage; the run enforces them rather than each stage choosing. After the attempts, the run *ends early* and the report says where and why. Mid-run the pipeline progresses or terminates. It never sits waiting for a human who isn't there.

**The effort ceiling is the only legitimate mid-run halt.** If the slice count blows past the spec's ceiling, the spec was wrong; continuing burns effort on a bad foundation. Stop, report, wait.

**No model names.** Tasks carry tiers; the tier map in this harness's CLAUDE.md or AGENTS.md resolves them.

## The decisions log

Every run keeps `work/<feature>/decisions.md`, written **as it goes**, not at the end. Two jobs: a run that dies mid-way — crash, closed laptop, context compaction — loses nothing it decided, and the next `/run <feature>` knows where to pick up.

Each stage appends to it the moment something happens. Nobody rewrites earlier lines.

```markdown
# <feature> — decisions log

## Progress
- 2026-12-11 14:02  plan      done — 6 slices, tier feature, ceiling 8
- 2026-12-11 14:20  slice 1   passed — 4 tests added, 61 passing
- 2026-12-11 14:31  slice 2   attempt 1 failed — expiry test times out
- 2026-12-11 14:40  slice 2   passed — 3 tests added, 64 passing

## Decisions
- [slice 2] parked — used the existing toast for the expiry error. Alternative: inline message. (src/routes/invite.tsx:22)
- [plan] assumed — invites expire after 7 days; spec is silent.
- [slice 4] question — needs a production email sender; none in STACK.md.
```

Kinds for the Decisions list: `parked`, `assumed`, `invented`, `changed`, `contradiction`, `argue` (a stage disagrees with the spec), `question` (irreversible or blocked), `@approved` (a marker added). One line each, the alternative named where there is one. A line in the log is the record; the stage's result block is a summary of it.

The final report's sections 1 and 2 are assembled from this file, so nothing parked early is forgotten by the time Ship writes.

### Resuming

`/run <feature>` when the log exists and its last Progress line isn't `ship done` resumes instead of starting over:

1. Read the log. The first stage or slice without a `done` / `passed` line is where work starts.
2. Return to the last good state: uncommitted changes belong to the slice that died, so discard them (`git stash` them first, so nothing is lost, and log the stash name). Every passed line has a commit behind it; if the last one doesn't, that slice isn't done.
3. Check the claim before trusting it: run the full suite. If it fails, the last slice marked passed isn't — treat it as not done and log that.
4. If tasks.md changed since plan logged `done` (a human edited it during a pause), rerun plan's consistency check before building.
5. Log `resumed at <stage/slice>` and continue. Decisions already in the log stay; the report carries them.

A finished run (`ship done`) doesn't restart on its own: `/run <feature>` points to the report. `--restart` starts over, renaming the old log to `decisions.<date>.md` so its history survives.

## Stages

**Plan** — reasoning tier. SPEC.md → tasks.md, feature tier tagged, effort ceiling written back to the spec. Blocking open questions stop here.

**Build** — standard tier. Stage 0 prep, then slices in order, each gated on implement → test → fast tests, with the full suite at set points. A failing slice blocks the next; bounded fix attempts, then terminate into the report.

**Review** — reasoning tier, in the other harness where the MCP link exists, otherwise same harness with the fallback noted. User-story test, the browser pass, then the six checks in parallel. Blocking findings go back to build for the retry limit.

**Ship** — light tier for copy. Tier × channel fan-out, all channels in parallel, everything into `out/`, unpublished.

Each stage hands the next what it produced, and writes what it decided to the decisions log. A stage that ends the run still hands over everything up to that point — a terminated run produces a report, never silence.

## Assembling the final report

Ship writes `out/report.md`, but the run owns what goes in it.

**Report decisions, not activity** — see RULES.md. Nobody needs the list of files touched or commands run; a report that narrates the run buries the two lines that actually needed a human. Order it so a reader who stops after the first section has still seen everything that changes what they do next:

**1 — Needs you.** Whatever the run couldn't settle:

- if the run ended early: which stage, why, what was attempted
- irreversible or genuinely blocked items, as questions
- blocking findings that survived their fix attempts
- **the rollout steps** from `out/rollout.md`, in full, when it exists, so nothing needed to go live is missed before deploying
- **every `@approved` marker added during the run** — the file, the component, and who asked for it. Listed even when a human did ask, because a report filed only when the agent judges it necessary is a report the agent can decide not to file. Unconditional listing is what makes an unrequested marker visible.

**2 — Decided without asking.** The price of not being interrupted. Read from the decisions log, not from memory:

- every parked decision, with the alternative named
- assumptions made where the spec was silent
- anything invented that nobody asked for
- anything in the existing setup that was changed, and why
- contradictions found between the spec, `context/` and the skills
- **where a stage would argue with the spec it was given** — the spec is approved, not correct, and a run that noticed the difference is the only chance to hear about it before the next feature inherits the same wording

**3 — Findings.** Check results, severity marked, blocking or advisory. One line per check including the clean ones, so a check that never ran is distinguishable from one that found nothing.

**4 — Produced.** What shipped against the spec's acceptance criteria, and the collateral in `out/` linked from the manifest.

**5 — Component registry.** From `design-system-guard --registry`: the approved components, then every unmarked component that is imported anywhere with its import count, then a count of the unmarked and unimported. **The whole codebase, not this run's diff** — in a new project the codebase is the backlog, and a component in use since before the framework arrived shows up in no diff. Inventory, not a finding; it doesn't block, and a long first list is expected.

**6 — Approve individually.** Legal amendment drafts from `out/legal/` — **approving the run never approves a legal change** — then skill proposals and LESSONS.md observations, each accept/decline.

A terminated run's report is the most useful one to get right: it's the only record of why the pipeline stopped, and section 1 is the whole report in that case.

Brevity is not a reason to hide a real problem. Default to a few lines per item; when something needs a paragraph, write the paragraph.

Surface the report when the run ends. The human opens it, reviews once, and approves.

## Skills learn from runs — with a gate

Any stage that hits a skill weakness ("plan keeps cutting slices too big") writes a **proposed skill change** — the diff plus one line of why — into `out/skill-proposals/`. Softer observations go as proposals for `skills/<name>/LESSONS.md`, read by that skill on later runs.

**No stage edits a skill directly, including this one.** An agent editing its own instructions mid-run is how a framework quietly rewrites itself into something nobody approved, and a LESSONS.md that anything can append to is a side door into every future run.

Proposals appear in the final report as accept/decline items. Approving one applies the diff to the framework repo, where it reaches every project from then on.
