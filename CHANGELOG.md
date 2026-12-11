# Changelog

What changed per framework version, in terms of what a project notices. `run` points here when a project's `found:` line in STACK.md is older than the framework.

## 1.8.0
- Slices run the fast tests (the slice's own plus related) instead of the full suite. The full suite runs at end of Stage 0, on slices touching shared ground, on the last slice, and on resume. STACK.md gains a fast command.
- STACK.md records the Found version (`found:`); `run` notes a mismatch in the report.

## 1.7.0
- Marketing is optional: it runs only when `context/DISTRIBUTION.md` exists. The changelog, report, rollout and legal drafts always run.
- voice-guard falls back to a clarity check without BRAND.md.

## 1.6.0
- Every run keeps `work/<feature>/decisions.md`; `/run <feature>` resumes an unfinished run.
- `--pause-after-plan` and `--restart` flags.
- Build commits once per passed slice on a feature branch.

## 1.5.0
- visualize removed; the final report is `out/report.md`.
- Review's browser pass signs in with `FOUND_TEST_EMAIL` / `FOUND_TEST_PASSWORD`; a11y needs no images; screenshots feed design-quality only.
- Review writes no code.
