import { fullSha, positive, read, requireState } from './authority.ts';
import { assess } from './shadow-review.ts';

// A reproducible list of the actual actions used by protected workflows.
// This is derived operational metadata. Never load a decision from this file.
export const reportPath = 'tools/workflow/action-inventory.json';

export function inventory(workflows: Map<string, string>) {
  const actions = new Map<string, Map<string, number>>();
  for (const [file, text] of workflows) {
    if (!/^[a-z0-9-]+\.ya?ml$/.test(file)) throw new Error('Invalid workflow name');
    for (const line of text.split(/\r?\n/)) {
      if (!/^\s*(?:-\s*)?uses\s*:/.test(line)) continue;
      const item = line.match(/^\s*(?:-\s*)?uses:\s*([a-zA-Z0-9_.\/-]+)@([a-f0-9]{40})\s*(?:#.*)?$/);
      if (!item) throw new Error('Unrecognized action');
      const key = item[1] + '@' + item[2];
      const counts = actions.get(key) ?? new Map<string, number>();
      counts.set(file, (counts.get(file) ?? 0) + 1);
      actions.set(key, counts);
    }
  }
  if (!actions.size) throw new Error('No pinned dependencies');
  const sorted = [...actions.keys()].sort().map(ref => ({
    ref, workflows: Object.fromEntries([...actions.get(ref)!.entries()].sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)),
  }));
  return JSON.stringify({ format: 1, actions: sorted }, null, 2) + '\n';
}

type Change = { filename: string; status: string; previous_filename?: string };
type Entry = { path: string; sha: string; type: string; mode: string; size: number };
type Tree = { truncated: boolean; tree: Entry[] };

export function inventoryOnly(files: Change[], count: number) {
  return files.length === 1 && count === 1 && files[0].filename === reportPath &&
    ['added', 'modified'].includes(files[0].status) && !files[0].previous_filename;
}

export function exactReport(old: string | null, proposed: string, expected: string) {
  return old !== expected && expected.length > 0 && proposed === expected && proposed.length <= 32768;
}

function files(sha: string) {
  requireState(fullSha(sha), 'Invalid revision');
  const result: Tree = read('git/trees/' + sha + '?recursive=1');
  const rows = result.tree.filter(e => e.type !== 'tree');
  const map = new Map(rows.map(e => [e.path, e]));
  requireState(result.truncated === false && rows.length === map.size, 'Incomplete tree');
  return map;
}

function blob(entry: Entry) {
  requireState(entry.type === 'blob' && entry.mode === '100644' && positive(entry.size) &&
    entry.size <= 65536 && fullSha(entry.sha), 'Unexpected object');
  const value = read('git/blobs/' + entry.sha);
  requireState(value.sha === entry.sha && value.encoding === 'base64', 'Missing data');
  const bytes = Buffer.from(value.content, 'base64');
  requireState(bytes.length === entry.size, 'Short blob');
  return bytes.toString('utf8');
}

export function report(base: string) {
  const tree = files(base);
  const data = new Map<string, string>();
  for (const [path, entry] of tree) {
    if (path.startsWith('.github/workflows/') && /\.ya?ml$/.test(path)) {
      data.set(path.slice('.github/workflows/'.length), blob(entry));
    }
  }
  const old = tree.get(reportPath);
  return { tree, expected: inventory(data), old: old ? blob(old) : null };
}

export function sameRemainder(before: Map<string, Entry>, after: Map<string, Entry>) {
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    if (path === reportPath) continue;
    const a = before.get(path), b = after.get(path);
    if (!a || !b || a.sha !== b.sha || a.type !== b.type || a.mode !== b.mode) return false;
  }
  return true;
}

export function reviewInventory(base: string, head: string) {
  const { tree, old, expected } = report(base);
  const after = files(head);
  const candidate = after.get(reportPath);
  requireState(candidate && sameRemainder(tree, after), 'Other differences');
  const proposed = blob(candidate);
  requireState(exactReport(old, proposed, expected), 'Stale or unnecessary inventory');
  const restored = new Map(after);
  const prior = tree.get(reportPath);
  if (prior) restored.set(reportPath, prior);
  else restored.delete(reportPath);
  return {
    normal: proposed === expected,
    rollback: restored.size === tree.size && restored.get(reportPath)?.sha === prior?.sha && sameRemainder(tree, restored),
    counterexample: !exactReport(old, proposed + 'x', expected) && !exactReport(expected, expected, expected),
  };
}

export type Proof = { normal: boolean; counterexample: boolean; rollback: boolean };

export function authorizeInventory(state: {
  files: Change[]; count: number; active: boolean; policy: string; base: string; head: string;
  expiresAt: number; open: number; ready: boolean; review: boolean; checked: number;
}, proof: Proof) {
  const decision = assess({
    family: 'inventory', base: state.base, head: state.head, revision: state.policy,
    observedAt: state.checked, validUntil: state.expiresAt, current: state.base === state.policy,
    protected: state.active, preview: state.ready, independent: state.review,
    inScope: inventoryOnly(state.files, state.count), evidence: state.count === state.files.length,
    budget: state.open === 1, normal: proof.normal,
    counterexample: proof.counterexample, rollback: proof.rollback,
  }, state.checked);
  requireState(decision.decision === 'eligible', 'Category not eligible');
  return decision;
}
