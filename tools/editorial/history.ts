import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { validateArchive } from '../archive';
import {
  checkSnapshot,
  digest,
  groups,
  hash,
  read,
  revisions,
  slug,
  snapshotSchema,
  social,
  type Snapshot,
} from './batch';

const required = z.string().trim().min(1);
const reason = required.max(300);
const version = z.int().nonnegative();
const reviewSchema = z.strictObject({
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
      en: false,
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
  const receipt = reviewSchema.parse(input);
  if (receipt.batch !== snapshot.name || receipt.base !== base)
    throw new Error(snapshot.name + ': stale review base');
  const expected = revisions(snapshot);
  const changes = (Object.keys(expected) as (keyof typeof expected)[]).filter(
    (k) => expected[k] !== receipt.versions[k],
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

const approved = z.strictObject({ snapshot: snapshotSchema, review: reviewSchema });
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
  return entry.parse({ ...body, id: digest(body) });
}

export function combine(active: Map<string, Approved>) {
  const items = Object.fromEntries(groups.map((group) => [group, [] as unknown[]]));
  const seen = new Map<string, string>();
  const wiki: Snapshot['wiki'] = {};
  for (const { snapshot } of active.values()) {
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
  return { data: validateArchive(items), wiki };
}

// A pending batch may depend on a source withdrawn by another batch.
// Bind its decision to the last withdrawal too, even if it was never live.
export function reviewBase(
  state: { bases: Map<string, number>; withdrawals: Map<string, number> },
  snapshot: Snapshot,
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
      const names = new Set<string>();
      approvedUI = change.batches[0].snapshot.ui;
      for (const { snapshot, review } of change.batches) {
        const name = snapshot.name;
        if (snapshot.ui !== approvedUI) throw new Error('Inconsistent interface revisions in release');
        if (names.has(name)) throw new Error('Duplicate release batch ' + name);
        names.add(name);
        checkSnapshot(snapshot);
        const decision = checkDecision(snapshot, reviewBase({ bases, withdrawals }, snapshot), review);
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

export function history(root: string) {
  const directory = join(root, 'editorial/history');
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .sort()
    .map((file, i) => {
      if (file !== historyFile(i + 1)) throw new Error('Missing or unexpected history file: ' + file);
      return entry.parse(JSON.parse(read(join(directory, file))));
    });
}
export const historyFile = (sequence: number) => String(sequence).padStart(6, '0') + '.json';

export function latestReview(root: string, name: string) {
  const path = join(root, 'editorial/reviews', slug.parse(name) + '.json');
  return existsSync(path) ? reviewSchema.parse(JSON.parse(read(path))) : undefined;
}
