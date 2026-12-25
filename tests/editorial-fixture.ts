import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { parse, stringify } from 'yaml';
import { batches, prepare, read } from '../tools/editorial/batch';
import { history, replay, type Edition } from '../tools/editorial/history';
import { prepareReview, recordReview } from '../tools/editorial/review';

// Never read or write actual human decisions. All simulated approvals, releases
// and interrupted edits belong to a disposable copy that has no Git metadata.
export function fixture() {
  mkdirSync('.cache', { recursive: true });
  const root = mkdtempSync(resolve('.cache', 'edition-test-'));
  for (const dir of ['site', 'content/wiki']) cpSync(dir, join(root, dir), { recursive: true });
  for (const file of [
    'editorial/batches.yaml',
    'editorial/glossary.yaml',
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
  const decide = (name: string, decision = 'approve', edition: Edition = state()) => {
    const file = prepareReview(root, edition, name);
    const packet = parse(read(file));
    const receipt = packet.review;
    receipt.decision = decision;
    receipt.editor = 'Fixture editor';
    receipt.reason = 'Fixture approval note';
    receipt.reviewedAt = '2026-01-01T00:00:00Z';
    for (const key in receipt.checks) receipt.checks[key] = true;
    for (const evidence of receipt.evidence) {
      evidence.original = true;
      evidence.identity = !!evidence.identityEvidence;
    }
    writeFileSync(file, stringify(packet, { lineWidth: 0 }));
    recordReview(root, edition, name);
    return receipt;
  };
  return {
    root,
    path,
    change,
    select,
    snapshot,
    state,
    decide,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}
