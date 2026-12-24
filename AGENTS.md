# Material repository

- Work from the repository root with the versions in .node-version and package.json. Use pnpm and keep the lockfile synchronized.
- This is a local bilingual preview. Keep info.md and LICENSE intact while working on the samples. Reserve migration and publication changes for their own tasks.
- Store facts in data/*.yaml and paired text in content/wiki/<id>/{zh,en}.md. Keep IDs stable. Review dates, units, attribution, uncertainty and every corresponding translation together.
- Distinguish a proposed submission from a completed tapeout. Preserve source date precision. Record the evidence for each specific assertion.
- A checked source means someone consulted that source. It does not represent editorial approval. Keep unconfirmed material clearly labelled. Never add private review notes or third-party source archives.
- The source of the JSON Schema is schemas/archive.ts. After changing the contract run `pnpm schema` and inspect the generated diff. Do not hand-edit generated schemas or dist.
- Use `pnpm validate` for data feedback and `pnpm check` for the full suite. For layout changes, inspect both languages on desktop and mobile. Report browser and CI coverage separately.
