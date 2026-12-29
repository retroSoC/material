import { existsSync, renameSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';
import { batches, digest, draftInspector, glossary, prepare, read, slug, type Batch } from './batch';
import { checkDecision, latestReview, reviewBase, reviewForm, type Edition, type Action } from './history';
import { save } from './translation';
import { readingCopy } from './reading-copy';

function selection(root: string, name: string) {
  const selected = batches(root).find((b) => b.name === slug.parse(name));
  if (!selected) throw new Error('Unknown batch ' + name);
  return selected;
}

export function prepareReview(root: string, state: Edition, name: string) {
  const snapshot = prepare(root, selection(root, name));
  const form = reviewForm(snapshot, reviewBase(state, snapshot));
  const file = join(root, '.cache/editorial', name + '.review.yaml');
  if (existsSync(file)) {
    const previous = parse(read(file));
    if (previous?.review?.base === form.base && digest(previous.copy) === digest(snapshot) &&
        digest(previous.glossary) === snapshot.glossary) return file;
    throw new Error('Stale review, preserve or move it before generating another: ' + file);
  }
  const content = { review: form, copy: snapshot, glossary: glossary(root) };
  save(
    join(root, '.cache/editorial', name + '.md'),
    readingCopy(snapshot, form, state.active.get(name)?.snapshot),
  );
  save(
    file,
    [
      '# Review Simplified Chinese, Taiwan Traditional Chinese, English, Japanese and every source. Edit only the review section.',
      '# Set decision to approve or changes-requested. Supply editor, ISO reviewedAt and public reason.',
      '# Never put confidential notes here. The decision will enter Git.',
      stringify(content, { lineWidth: 0 }),
    ].join('\n'),
  );
  return file;
}

// This operation records an editorial declaration. Git review is the attribution
// boundary. It cannot create an approval merely by calculating a fingerprint.
export function recordReview(root: string, state: Edition, name: string) {
  const snapshot = prepare(root, selection(root, name));
  const file = join(root, '.cache/editorial', name + '.review.yaml');
  const packet = parse(read(file));
  if (digest(packet.copy) !== digest(snapshot) || digest(packet.glossary) !== snapshot.glossary)
    throw new Error('Stale review packet or changed review material: ' + name);
  const review = checkDecision(snapshot, reviewBase(state, snapshot), packet.review);
  if (Date.parse(review.reviewedAt) > Date.now()) throw new Error('Future review timestamp');
  save(join(root, 'editorial/reviews', name + '.json'), JSON.stringify(review, null, 2) + '\n');
  renameSync(file, file + '.recorded-' + randomUUID());
  return review.decision;
}

export function candidates(root: string, state: Edition, names: string[], reason: string): Action {
  const issues: string[] = [];
  if (state.legacy || state.trilingual) {
    const missing = [...state.active.keys()].filter(name => !names.includes(name));
    if (missing.length) issues.push('Migrate every active batch to four languages together. Missing: ' + missing.join(', '));
  }
  const list = new Map(batches(root).map(batch => [batch.name, batch]));
  const inspect = draftInspector(root, true);
  const selected = names.flatMap((name) => {
    try {
      const batch = list.get(slug.parse(name));
      if (!batch) throw new Error('Unknown batch ' + name);
      const snapshot = inspect(batch);
      const receipt = latestReview(root, name);
      if (!receipt) throw new Error('no editorial decision');
      const review = checkDecision(snapshot, reviewBase(state, snapshot), receipt);
      if (review.decision !== 'approve') throw new Error('changes requested');
      return [{ snapshot, review }];
    } catch (e) {
      issues.push(name + ': ' + (e as Error).message);
      return [];
    }
  });
  if (issues.length) throw new Error(issues.join('\n'));
  return { kind: 'publish', batches: selected, reason };
}

export function batchStatus(root: string, state: Edition, batch: Batch) {
  return batchStatuses(root, state, [batch])[0]!;
}

export function batchStatuses(root: string, state: Edition, list: Batch[]) {
  const inspect = draftInspector(root);
  return list.map((batch) => statusOf(root, state, batch, inspect));
}

function statusOf(root: string, state: Edition, batch: Batch, inspect: ReturnType<typeof draftInspector>) {
  const name = batch.name;
  const current = state.active.get(name);
  const base = state.bases.get(name) ?? 0;
  const live = current ? 'v' + base : base ? 'withdrawn' : 'unpublished';
  let candidate;
  try {
    candidate = inspect(batch);
  } catch (e) {
    return { name, live, status: 'incomplete', detail: (e as Error).message };
  }
  const pending = candidate.data.sources.filter((s) => s.verification === 'pending');
  if (pending.length)
    return { name, live, status: 'pending evidence', detail: pending.map((s) => s.id).join(', ') };
  // The active edition has one approved interface across all its snapshots.
  // Compare the draft to that effective public version, without modifying any
  // receipt or changing the per-batch checks required to publish a revision.
  if (
    current &&
    state.approvedUI === candidate.ui &&
    digest({ ...current.snapshot, ui: state.approvedUI }) === digest(candidate)
  )
    return { name, live, status: 'published' };
  const review = latestReview(root, name);
  if (!review) return { name, live, status: 'awaiting review' };
  try {
    checkDecision(candidate, reviewBase(state, candidate), review);
  } catch (e) {
    return { name, live, status: 'outdated', detail: (e as Error).message };
  }
  return { name, live, status: review.decision === 'approve' ? 'approved' : review.decision };
}
