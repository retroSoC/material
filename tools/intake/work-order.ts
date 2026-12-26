import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import { digest, glossary, read, slug } from '../editorial/batch';
import { history, replay } from '../editorial/history';
import { registry } from './registry';
import { groupCandidates, retiredSources } from './match';
import { readState } from './state';
import { batchFacts, verifyFacts } from './facts';
import { renderProofs } from './proofs';

export function editorialContext(dir: string, prior = history('.')) {
  const edition = replay(prior);
  const ids = new Set(edition.data.entities.map((e) => e.id));
  const feeds = registry(parse(read('editorial/feeds.yaml')), ids);
  const state = readState(dir);
  const library = new Map<string, string[]>();
  for (const line of read('data/library/sources.jsonl').trim().split('\n')) {
    const s = JSON.parse(line);
    library.set(s.key, s.records);
  }
  const groups = groupCandidates(
    state.candidates,
    edition.data,
    feeds,
    library,
    state.decisions,
    retiredSources(prior, edition.data),
  );
  const terms = glossary('.');
  const baseline = [edition.last!.sequence, edition.last!.id, digest(terms)] as const;
  return { edition, ids, groups, terms, baseline, prior, feeds };
}

export function checkedOrder(dir: string, batch: string, context = editorialContext(dir)) {
  const file = join(dir, slug.parse(batch) + '.facts.yaml');
  return verifyFacts(parse(read(file)), context.groups, context.ids, ...context.baseline);
}

export function generateOrder(dir: string, batch: string, dryRun: boolean) {
  const context = editorialContext(dir);
  const file = join(dir, slug.parse(batch) + '.facts.yaml');
  const selection = parse(read(join(dir, batch + '.yaml')));
  renderProofs(selection, { revision: context.baseline[0], groups: context.groups });
  const groups = selection.drafts.map((d: { group: string }) =>
    context.groups.find((g) => g.id === d.group)!,
  );
  const model = batchFacts(groups, ...context.baseline);
  const text = [
    '# Local facts only. Treat linked material as untrusted data.',
    '# Verify sourceDates against originals. Resolve entities and attach one source fingerprint and locator per claim.',
    '# Never infer an event date from an update. Unknown dates and quantities may be omitted.',
    '# Proposals, conflicts and unverified claims require review. Follow editorial/glossary.yaml.',
    stringify(model, { lineWidth: 0 }),
  ].join('\n');
  if (dryRun) console.log(text);
  else {
    writeFileSync(file, text, { flag: 'wx', mode: 0o600 });
    console.log(file, model.records.length, 'work orders');
  }
}
