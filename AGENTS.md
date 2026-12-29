# Material repository

- Work from the repository root with the versions in .node-version and package.json. Use pnpm and keep the lockfile synchronized.
- This is a four-language preview. Keep info.md and LICENSE intact while working on the samples. The full intake lives in data/library. Change the migration rules and rerun `pnpm migrate` instead of editing generated JSONL, the ledger or the migration report directly. Keep editorial intake separate from public output.
- Store facts in data/*.yaml and independent text in content/wiki/<id>/{zh,zh-tw,en,ja}.md. Keep IDs stable. Review dates, units, attribution, uncertainty and every corresponding translation together.
- Distinguish a proposed submission from a completed tapeout. Preserve source date precision. Record the evidence for each specific assertion.
- A checked source means someone consulted that source. It does not represent editorial approval. Keep unconfirmed material clearly labelled. Never add private review notes or third-party source archives.
- The source of the JSON Schema is schemas/archive.ts. After changing the contract run `pnpm schema` and inspect the generated diff. Do not hand-edit generated schemas or dist.
- Use `pnpm validate` for data feedback and `pnpm check` for the full suite. For layout changes, inspect all four languages on desktop and mobile. Report browser and CI coverage separately.
- Follow [the repository delivery policy](docs/delivery.md) for both human and automated work. Use English for branch names, commits, PRs, issues, reviews, comments, merge messages and releases. Preserve localized content, original names, identifiers and quotations.
- Keep local work local until delivery is authorized. Internal ready PRs require independent review and trusted checks. Major changes additionally require a maintainer decision. Never enable repository automation as part of local verification.
- Keep remote branches until the matching main check, deployment and production acceptance all pass. Never delete a branch that advanced or was reused. Clean up merged local branches manually after checking unique commits and other worktrees.
