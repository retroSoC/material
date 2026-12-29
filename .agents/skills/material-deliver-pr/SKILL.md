---
name: material-deliver-pr
description: Prepare a short Material branch for review, hand off a draft PR, or trace a GitHub Actions failure through the current revision. Use for delivery and CI follow-up. Skip local-only validation and planning.
---

# Deliver a Material change

Follow [the repository delivery policy](../../../docs/delivery.md). Write all Git and GitHub collaboration in English, including generated commits, PR title and body, reviews and squash messages. Preserve source names, identifiers and localized quotations. Use the [PR template](../../../.github/PULL_REQUEST_TEMPLATE.md).

Use the trusted automatic route for authorized internal ready PRs only after its separate rollout. Require independent AI review for the exact revision and maintainer approval for major changes. Keep branches on any missing or stale evidence. Never request deletion on merge. Only the protected cleanup job may remove an automated remote branch after the matching main run, deployment and production acceptance. Clean local merged branches manually after checking squash evidence, worktrees and unique commits.

Use local Git and the authenticated gh CLI for retroSoC/material. Respect the requested scope throughout. A readiness assessment alone never authorizes a branch, staging, commits, metrics writes, retries or publishing. For a local-only request skip remote checks and identify what remains unverified.

## Prepare one reviewable goal

- Check the repository, remote, branch, working tree, upstream and task owner. Preserve existing work. Start a new task from current main on a short dev/ branch. Use a separate worktree for independent concurrent writers. Keep related sources, tests and generated outputs together. A disconnected writer has not handed off their branch.
- Use the material-verify-changes skill for local evidence. Inspect staged changes and run `git diff --cached --check`. Keep intake archives, private notes, .cache, dist, credentials and raw logs out of the public PR. Separate source changes from generated counts. Give a rollback path and list missing evidence.
- Before publishing, confirm the task authorizes the exact repository and branch. Check for an existing PR using `gh pr list --repo retroSoC/material --head <branch> --state all`. Reuse an open PR. Check for previous completion or closure before retrying. Push only the task branch and create a draft targeting main unless instructed otherwise. Never force-push or discard local work during handoff.

## Verify delivery

Record the PR number, owner, base, head SHA and next step. Use `gh pr view <number> --json baseRefName,baseRefOid,headRefOid,isDraft,state,url` and `gh pr checks <number> --watch`. Recheck the head after waiting. On a new push discard stale evidence. Check the current base and verify that preview ran successfully in Check bilingual preview for this PR and was reported by GitHub Actions. Follow the check link to the Actions run. Use `gh run view <run-id> --json event,headSha,headBranch,jobs,conclusion,url` and verify the workflow path via `gh api repos/retroSoC/material/actions/runs/<run-id> --jq .path`. Expect a pull_request run of .github/workflows/check.yml for this PR revision. Confirm the tested merge still covers the current base. A test merge SHA can differ from the PR head. For main require a separate push run on main matching the merged SHA. A manual run, a skipped job or a previous green revision does not establish readiness.

For failures inspect the first failing step via `gh run view <run-id> --log-failed`. Summarize without publishing logs. Separate setup, assertions and permissions. Deduplicate by PR, revision and cause. Only retry an identified transient failure once when authorized. Stop after two unsuccessful repair rounds or when ownership, budget or authority is unclear.

Start with a draft. Stop there for a readiness-only request. Follow the user's current delegation for delivery. Before a merge require the exact current head and base, successful required preview, independent review of the actual changes and the protected review run linked to that preview and attempt. A diagnostic about data associations alone cannot approve tooling. Never bypass protection or use an unrelated earlier run.

For an authorized cloud handoff, confirm the branch is tracked and clean with `pnpm exec tsx tools/workflow/handoff-evidence.ts <task> <pr> <scope> <attempts>`. This is read-only. Stop local writing first. Only a deliberate `--release <full-head>` reserves a revision. The alternative `--repair <full-head>` permits a bounded generated-only repair for that failed revision. Verify the new remote head, a new preview and its independent review before resuming.

Use the [protected merge workflow](../../../.github/workflows/material-merge.yml) only within its live operator or category policy. Verify the actual actor and main push check after merging. For autonomous inventory maintenance, review the exact report generated from trusted workflows. Changes to authorization, job permissions or release scope stay with governance. Never deploy or release from this skill. Clean up only completed, unchanged task branches under the user's delegation.

For an authorized emergency stop, disable the affected writer or merge workflow with local gh and cancel its pending and running jobs. Verify the actual remote refs before restarting. A mode change alone does not stop an in-flight operation.

## Local pilot metrics

Before a new comparison batch starts, register its original goal IDs once using `pnpm workflow cohort <new-batch> <kind> <target> <hours> <max-retries-per-goal> <goal> [goal ...]`. Use one category and endpoint. Keep subtask and retry evidence under the original ID. Preserve unknown records in the denominator. Check the observation deadline and resource ceiling before a retry. Treat earlier unregistered runs as descriptive samples only. Do not infer zero interventions from missing records.

For an active measurement batch, use `pnpm workflow --help` for arguments. One owner records one opaque ID per original goal. Set the target to merge for end-to-end delivery. Record each human correction, approval and takeover, including a manual merge. Record the PR SHA only after verifying its checks, and the merge SHA only after main passes. On a new push or invalidated result, immediately record `blocked` before waiting. This retires prior run IDs. Use only the current verified SHA, PR number and distinct PR and main run IDs. Recording results never substitutes for checking GitHub. Keep cancellations, timeouts and reverts in the batch. Do not upload local observations.

Compare like-for-like registered batches with `pnpm workflow compare <earlier-batch> <later-batch>`. Keep provisional windows, missing observations and costs separate. Use the weekly read-only review for exceptions and workload trends. Before changing a skill, replay a representative success and refusal under its previous and proposed versions. Recheck the toolchain, model assumptions and commands. Restore an earlier skill through a reviewed corrective PR if the replacement regresses.
