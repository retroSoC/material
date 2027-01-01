import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { lastBilingualRevision, lastTrilingualRevision } from '../../site/src/lib/record-keys';
import { validateArchive } from '../archive';
import {
  checkSnapshot,
  digest,
  groups,
  hash,
  legacySnapshot,
  legacySnapshotSchema,
  trilingualSnapshot,
  trilingualSnapshotSchema,
  read,
  revisions,
  slug,
  snapshotSchema,
  social,
  type PublishedSnapshot,
  type Snapshot,
} from './batch';

const required = z.string().trim().min(1);
const reason = required.max(300);
const version = z.int().nonnegative();
const legacyReviewSchema = z.strictObject({
  batch: slug,
  base: version,
  versions: z.strictObject({ facts: hash, zh: hash, en: hash, glossary: hash, ui: hash }),
  decision: z.enum(['approve', 'changes-requested']),
  editor: required,
  reviewedAt: z.iso.datetime({ offset: true }),
  checks: z.strictObject({
    facts: z.boolean(),
    zh: z.boolean(),
    en: z.boolean(),
    terminology: z.boolean(),
    numbersAndUnits: z.boolean(),
    attributionAndUncertainty: z.boolean(),
    interfaceCopy: z.boolean(),
    captionsAndAltText: z.boolean(),
  }),
  evidence: z.array(
    z.strictObject({
      id: slug,
      original: z.boolean(),
      identity: z.boolean(),
      identityEvidence: z.string(),
    }),
  ),
  reason,
});
const trilingualReviewSchema = legacyReviewSchema.extend({
  versions: legacyReviewSchema.shape.versions.extend({ 'zh-tw': hash }),
  checks: legacyReviewSchema.shape.checks.extend({ 'zh-tw': z.boolean() }),
});
const reviewSchema = trilingualReviewSchema.extend({
  versions: trilingualReviewSchema.shape.versions.extend({ ja: hash }),
  checks: trilingualReviewSchema.shape.checks.extend({ ja: z.boolean() }),
});
const storedReview = z.union([legacyReviewSchema, trilingualReviewSchema, reviewSchema]);
export type Review = z.infer<typeof reviewSchema>;

export function reviewForm(snapshot: Snapshot, base: number) {
  return {
    batch: snapshot.name,
    base,
    versions: revisions(snapshot),
    decision: 'pending',
    editor: '',
    reviewedAt: '',
    reason: '',
    checks: {
      facts: false,
      zh: false,
      'zh-tw': false,
      en: false,
      ja: false,
      terminology: false,
      numbersAndUnits: false,
      attributionAndUncertainty: false,
      interfaceCopy: false,
      captionsAndAltText: false,
    },
    evidence: snapshot.data.sources.map((s) => ({
      id: s.id,
      original: false,
      identity: false,
      identityEvidence: s.authorUrl ?? '',
    })),
  };
}

export function checkDecision(snapshot: Snapshot, base: number, input: unknown): Review {
  const receipt = storedReview.parse(input);
  if (!('zh-tw' in receipt.checks) || !('zh-tw' in receipt.versions))
    throw new Error(snapshot.name + ': stale review (zh-tw)');
  if (!('ja' in receipt.checks) || !('ja' in receipt.versions))
    throw new Error(snapshot.name + ': stale review (ja)');
  return verifyReceipt(snapshot, base, reviewSchema.parse(receipt));
}

function verifyReceipt<T extends z.infer<typeof storedReview>>(snapshot: PublishedSnapshot, base: number, receipt: T): T {
  if (receipt.batch !== snapshot.name || receipt.base !== base)
    throw new Error(snapshot.name + ': stale review base');
  const expected = revisions(snapshot);
  const recorded: typeof expected = receipt.versions;
  const changes = (Object.keys(expected) as (keyof typeof expected)[]).filter(
    (k) => expected[k] !== recorded[k],
  );
  if (changes.length) throw new Error(snapshot.name + ': stale review (' + changes.join(', ') + ')');
  if (receipt.decision === 'changes-requested') return receipt;
  const missing = Object.entries(receipt.checks)
    .filter(([, ok]) => !ok)
    .map(([key]) => key);
  if (missing.length) throw new Error(snapshot.name + ': missing editorial checks: ' + missing.join(', '));
  const checks = new Map(receipt.evidence.map((s) => [s.id, s]));
  if (checks.size !== receipt.evidence.length || checks.size !== snapshot.data.sources.length)
    throw new Error('Review source list mismatch');
  for (const s of snapshot.data.sources) {
    const check = checks.get(s.id);
    if (!check?.original) throw new Error(s.id + ': original source was not checked by editor');
    if (
      social(s.url) &&
      (!check.identity || !z.url({ protocol: /^https$/ }).safeParse(check.identityEvidence).success)
    ) {
      throw new Error(s.id + ': verify the author and cite identity evidence');
    }
  }
  return receipt;
}

// Legacy records are valid evidence only inside the original hash chain. Never
// infer the additional translation, or attribute its review to an old editor.
const approved = z.union([
  z.strictObject({ snapshot: legacySnapshotSchema, review: legacyReviewSchema }),
  z.strictObject({ snapshot: trilingualSnapshotSchema, review: trilingualReviewSchema }),
  z.strictObject({ snapshot: snapshotSchema, review: reviewSchema }),
]);
type Approved = z.infer<typeof approved>;
const action = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('publish'), batches: z.array(approved).min(1), reason }),
  z.strictObject({ kind: z.literal('withdraw'), target: slug, editor: required, reason }),
]);
export type Action = z.infer<typeof action>;
const entry = z.strictObject({
  sequence: z.int().positive(),
  previous: hash.nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  action,
  id: hash,
});
export type Entry = z.infer<typeof entry>;

export function issue(
  previous: Entry | undefined,
  change: Action,
  createdAt = new Date().toISOString(),
): Entry {
  const body = {
    sequence: (previous?.sequence ?? 0) + 1,
    previous: previous?.id ?? null,
    createdAt,
    action: action.parse(change),
  };
  if (body.action.kind === 'publish' && body.action.batches.some(b => legacySnapshot(b.snapshot)))
    throw new Error('A new publication requires independent zh-tw translations and review');
  if (body.action.kind === 'publish' && body.action.batches.some(b => trilingualSnapshot(b.snapshot)))
    throw new Error('A new publication requires independent ja translations and review');
  return entry.parse({ ...body, id: digest(body) });
}

export function combine(active: Map<string, Approved>) {
  const items = Object.fromEntries(groups.map((group) => [group, [] as unknown[]]));
  const seen = new Map<string, string>();
  const wiki: Snapshot['wiki'] = {};
  const legacy = [...active.values()].some(({ snapshot }) => legacySnapshot(snapshot));
  const trilingual = [...active.values()].some(({ snapshot }) => trilingualSnapshot(snapshot));
  for (const { snapshot } of active.values()) {
    if (legacy !== legacySnapshot(snapshot))
      throw new Error('Migrate every active batch to three languages together');
    if (trilingual !== trilingualSnapshot(snapshot))
      throw new Error('Migrate every active batch to four languages together');
    for (const group of groups)
      for (const row of snapshot.data[group]) {
        const key = digest([group, row, snapshot.wiki[row.id] ?? null]);
        const existing = seen.get(row.id);
        if (existing && existing !== key)
          throw new Error(row.id + ': incompatible shared versions, publish the dependent batches together');
        if (!existing) items[group].push(row);
        seen.set(row.id, key);
      }
    Object.assign(wiki, snapshot.wiki);
  }
  return { data: validateArchive(items, legacy, trilingual), wiki, legacy, trilingual };
}

// A pending batch may depend on a source withdrawn by another batch.
// Bind its decision to the last withdrawal too, even if it was never live.
export function reviewBase(
  state: { bases: Map<string, number>; withdrawals: Map<string, number> },
  snapshot: PublishedSnapshot,
) {
  let base = state.bases.get(snapshot.name) ?? 0;
  for (const group of groups)
    for (const row of snapshot.data[group]) {
      base = Math.max(base, state.withdrawals.get(row.id) ?? 0);
    }
  return base;
}

export function replay(
  entries: Entry[],
  onEdition?: (revision: number, snapshot: ReturnType<typeof combine>) => void,
) {
  const active = new Map<string, Approved>();
  const bases = new Map<string, number>();
  const withdrawals = new Map<string, number>();
  let last: Entry | undefined;
  // An interface review belongs to the release, independently of the lifetime
  // of the content that accompanied it. A withdrawal never changes this value.
  let approvedUI: string | undefined;
  let latestLanguages = 2;
  for (const input of entries) {
    const current = entry.parse(input);
    const { id, ...body } = current;
    if (
      digest(body) !== id ||
      current.sequence !== (last?.sequence ?? 0) + 1 ||
      current.previous !== (last?.id ?? null)
    ) {
      throw new Error('Invalid publication history at revision ' + current.sequence);
    }
    const change = current.action;
    if (change.kind === 'publish') {
      const legacy = legacySnapshot(change.batches[0].snapshot);
      const three = trilingualSnapshot(change.batches[0].snapshot);
      if (legacy && (latestLanguages > 2 || current.sequence > lastBilingualRevision))
        throw new Error('Cannot publish a new bilingual snapshot after the legacy history');
      if (three && (latestLanguages > 3 || current.sequence > lastTrilingualRevision))
        throw new Error('Cannot publish a trilingual snapshot after the four-language migration');
      latestLanguages = legacy ? 2 : three ? 3 : 4;
      const names = new Set<string>();
      approvedUI = change.batches[0].snapshot.ui;
      for (const { snapshot, review } of change.batches) {
        if (legacySnapshot(snapshot) !== legacy || trilingualSnapshot(snapshot) !== three) throw new Error('Mixed snapshot languages');
        const name = snapshot.name;
        if (snapshot.ui !== approvedUI) throw new Error('Inconsistent interface revisions in release');
        if (names.has(name)) throw new Error('Duplicate release batch ' + name);
        names.add(name);
        checkSnapshot(snapshot);
        const decision = verifyReceipt(snapshot, reviewBase({ bases, withdrawals }, snapshot), review);
        if (decision.decision !== 'approve') throw new Error('Changes requested for ' + name);
        if (Date.parse(decision.reviewedAt) > Date.parse(current.createdAt))
          throw new Error('Review is dated after publication');
        if (active.has(name) && digest(active.get(name)!.snapshot) === digest(snapshot))
          throw new Error('No change to ' + name);
        active.set(name, { snapshot, review });
        bases.set(name, current.sequence);
      }
    } else {
      // Each batch contains its entire reference closure, so source withdrawal
      // also removes every indirect consumer. A fresh review is needed to return.
      const affected = [...active].filter(([, b]) =>
        groups.some((g) => b.snapshot.data[g].some((row) => row.id === change.target)),
      );
      if (!affected.length) throw new Error('No active record ' + change.target);
      withdrawals.set(change.target, current.sequence);
      for (const [name] of affected) {
        active.delete(name);
        bases.set(name, current.sequence);
      }
    }
    // Expose only validated public fields, never decisions or draft batches.
    if (change.kind === 'publish' || onEdition) {
      const snapshot = combine(active);
      onEdition?.(current.sequence, snapshot);
    }
    last = current;
  }
  return { last, active, bases, withdrawals, approvedUI, ...combine(active) };
}
export type Edition = ReturnType<typeof replay>;

function readEntries(root: string, through?: number) {
  const directory = join(root, 'editorial/history');
  const files = existsSync(directory) ? readdirSync(directory).sort() : [];
  for (const [i,file] of files.entries()) {
    if (file !== historyFile(i + 1)) throw new Error('Missing or unexpected history file: ' + file);
  }
  if (through !== undefined && (!Number.isSafeInteger(through) || through < 1 || through > files.length))
    throw new Error('Unavailable historical revision');
  return files.slice(0,through).map(file=>entry.parse(JSON.parse(read(join(directory,file)))));
}

// Live reads always parse every entry. Historical comparisons only need
// the contiguous prefix up to their pinned revision, including all receipts.
export function history(root: string) {
  return readEntries(root);
}

export function historicalEdition(root: string, through: number) {
  return replay(readEntries(root,through));
}
export const historyFile = (sequence: number) => String(sequence).padStart(6, '0') + '.json';

export function latestReview(root: string, name: string) {
  const path = join(root, 'editorial/reviews', slug.parse(name) + '.json');
  return existsSync(path) ? storedReview.parse(JSON.parse(read(path))) : undefined;
}
