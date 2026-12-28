import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { parse, stringify } from 'yaml';
import { batches, draftInspector, prepare, read } from '../tools/editorial/batch';
import { checkDecision, history, replay, reviewBase, reviewForm, type Edition } from '../tools/editorial/history';
import { prepareReview, recordReview } from '../tools/editorial/review';
import { save } from '../tools/editorial/translation';

// Simulated decisions can only be written under a newly allocated disposable
// root. Optionally copy the committed history for a full migration rehearsal.
export function fixture({ withHistory = false } = {}) {
  mkdirSync('.cache', { recursive: true });
  const root = mkdtempSync(resolve('.cache', 'edition-test-'));
  for (const dir of ['site', 'content/wiki']) cpSync(dir, join(root, dir), { recursive: true });
  if (withHistory) cpSync('editorial/history', join(root, 'editorial/history'), { recursive: true });
  for (const file of [
    'editorial/batches.yaml',
    'editorial/glossary.yaml',
    ...(withHistory ? ['data/insights.yaml', 'data/profiles.yaml'] : []),
    'tools/archive.ts',
    'tools/tapeouts.ts',
    'schemas/archive.ts',
    'tsconfig.json',
    'astro.config.mjs',
    ...['entities', 'news', 'events', 'metrics', 'geography', 'tapeouts', 'sources'].map(
      (s) => 'data/' + s + '.yaml',
    ),
  ]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    cpSync(file, join(root, file));
  }
  const path = (file: string) => join(root, file);
  const change = (file: string, old: string, replacement: string) => {
    const text = read(path(file));
    if (!text.includes(old)) throw new Error('Fixture did not match ' + file);
    writeFileSync(path(file), text.replace(old, replacement));
  };
  const select = (name: string) => batches(root).find((b) => b.name === name)!;
  const snapshot = (name: string) => prepare(root, select(name));
  const state = () => replay(history(root));
  function attest(receipt: ReturnType<typeof reviewForm>, decision: string) {
    receipt.decision = decision;
    receipt.editor = 'Fixture editor';
    receipt.reason = 'Fixture approval note';
    receipt.reviewedAt = withHistory ? new Date().toISOString() : '2026-01-01T00:00:00Z';
    for (const key of Object.keys(receipt.checks) as (keyof typeof receipt.checks)[]) receipt.checks[key] = true;
    for (const evidence of receipt.evidence) {
      evidence.original = true;
      evidence.identity = !!evidence.identityEvidence;
    }
  }
  const decide = (name: string, decision = 'approve', edition: Edition = state()) => {
    const file = prepareReview(root, edition, name);
    const packet = parse(read(file));
    const receipt = packet.review;
    attest(receipt, decision);
    writeFileSync(file, stringify(packet, { lineWidth: 0 }));
    recordReview(root, edition, name);
    return receipt;
  };
  const decideAll = (edition: Edition = state()) => {
    const inspect = draftInspector(root, true);
    return batches(root).map(batch => {
      const snapshot = inspect(batch);
      const base = reviewBase(edition, snapshot);
      const form = reviewForm(snapshot, base);
      attest(form, 'approve');
      const receipt = checkDecision(snapshot, base, form);
      save(path('editorial/reviews/' + batch.name + '.json'), JSON.stringify(receipt, null, 2) + '\n');
      return batch.name;
    });
  };
  return {
    root,
    path,
    change,
    select,
    snapshot,
    state,
    decide,
    decideAll,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}
