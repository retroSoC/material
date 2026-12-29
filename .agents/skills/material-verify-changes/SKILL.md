---
name: material-verify-changes
description: Select and verify Material repository changes, including generated drift, preview coverage and delivery evidence. Use for a diff or validation request. Skip pure planning, editorial judgments and remote PR management.
---

# Verify Material changes

Follow [the repository delivery policy](../../../docs/delivery.md). Use English for Git and GitHub collaboration and preserve localized evidence. Verification alone grants no publication or cleanup authority.

Work at the repository root. Read AGENTS.md. For a strictly read-only request skip installs, regeneration, builds and any checks that write files. If project tools are unavailable use Git status and diff statistics, and report missing checks. Confirm Node matches .node-version and pnpm matches package.json. For a fresh checkout use `pnpm install --frozen-lockfile`. Do not upgrade tooling to make a check pass.

1. Inspect `git status --short --branch` and run `pnpm workflow plan`. This compares the merge base with origin/main to the local tree, including staged and untracked paths. For committed snapshots use `pnpm workflow plan <base> <head>`. If a ref is missing, resolve the intended base before claiming coverage. Inspect the actual diff as well. The inventory is advisory.
2. Separate handwritten changes, generated changes and unrelated local work. Investigate unexpected paths before delivery.
3. Choose early feedback according to the diff. For data, mappings and generated files run `pnpm validate`. It already compares the schema and migration outputs. For authorized contract edits regenerate with `pnpm schema`. For migration rule edits use `pnpm migrate`. Inspect the generated diff against the source change. Never fix drift by editing outputs, changing expectations to fit, or weakening checks.
4. Run `pnpm check` before delivery. Its build already includes validation. The browser suite serves the built preview on port 4382. Serialize full local checks on the same host. Do not stop another workspace's service. For a CI-only route issue reproduce with SITE_BASE=/material/ for both build and browser tests.
5. For layout work inspect zh, zh-tw, en and ja at desktop and mobile widths. Report what was visually inspected separately from Playwright results. Mobile emulation is not a physical device check.

For an explicitly authorized local repair of committed generator drift, use `pnpm workflow repair <full-HEAD-sha> <schema|migration|both>` on a trusted, clean dev/ branch. Select the narrowest approved scope. It runs the committed toolchain in a temporary clone with cached dependencies. It applies a verified generated diff for local review only. Never run it on an untrusted checkout or use a rehearsal claim as authorization.

Inspect the resulting diff and rerun the full checks on the delivery revision. The local attempt record under `.cache/workflow/repair/` limits each checkout to one run per HEAD. Use `--retry-transient` only when one transient retry is authorized. For a stopped attempt, diagnose the cause before taking further action.

Report base and tested revision, dirty state, source and generated changes, first failing step, checks actually run and missing evidence. Label local, browser and hosted results separately. A green build neither establishes editorial approval nor authorizes a release.

For reproducibility work, `pnpm exec tsx tools/workflow/replay.ts` emits a manifest in a clean checkout. Use `--verify <trusted.json>` for the same commit and environment. For the same commit on different platforms, compare both clean manifests with identical tool versions and site base. Use `--compare-output <trusted.json>` to isolate output differences across platforms or revisions. Only `--verify` checks the complete recorded environment. Compare the actual preview bytes even if lockfile fingerprints match. Keep manifests outside Git. Neither mode provides browser evidence.
