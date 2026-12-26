import { digest, groups } from '../editorial/batch';
import { replay, type Entry } from '../editorial/history';
import { catalog, compare, type Catalog } from './contract';

export function replayDataset(log: Entry[]) {
  let current: Catalog = new Map();
  const reports: {
    revision: number;
    counts: Record<string, number>;
    total: number;
    contentHash: string;
    changes: ReturnType<typeof compare>;
  }[] = [];
  const edition = replay(log, (revision, snapshot) => {
    const next = catalog(snapshot);
    reports.push({
      revision,
      counts: Object.fromEntries(groups.map((group) => [group, snapshot.data[group].length])),
      total: next.size,
      contentHash: digest(Object.fromEntries([...next].map(([key, row]) => [key, row.contentHash]))),
      changes: compare(current, next),
    });
    current = next;
  });
  return { edition, reports, current };
}

export type Replay = ReturnType<typeof replayDataset>;
