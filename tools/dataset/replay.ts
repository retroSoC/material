import { digest, groups } from '../editorial/batch';
import { replay, type Entry } from '../editorial/history';
import { catalog, compare, type Catalog } from './contract';

export function replayDataset(log: Entry[]) {
  let current: Catalog = new Map();
  let previousLegacy = false;
  const reports: {
    revision: number;
    counts: Record<string, number>;
    total: number;
    contentHash: string;
    changes: ReturnType<typeof compare>;
  }[] = [];
  const edition = replay(log, (revision, snapshot) => {
    const next = catalog(snapshot);
    // The new language requires a fresh download, not a correction notice on
    // every existing fact. New and later content hashes cover all three texts.
    const comparison = previousLegacy && !snapshot.legacy ? catalog(snapshot, true) : next;
    reports.push({
      revision,
      counts: Object.fromEntries(groups.map((group) => [group, snapshot.data[group].length])),
      total: next.size,
      contentHash: digest(Object.fromEntries([...next].map(([key, row]) => [key, row.contentHash]))),
      changes: compare(current, comparison),
    });
    current = next;
    previousLegacy = snapshot.legacy;
  });
  return { edition, reports, current };
}

export type Replay = ReturnType<typeof replayDataset>;
