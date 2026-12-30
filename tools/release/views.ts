import assert from 'node:assert/strict';

// Partition the same manifest independently for every viewport. No shard
// builds its own site or writes release receipts.
export function planViews(paths: string[], widths: number[], cpus: number) {
  const count = cpus >= 4 && paths.length >= 1000 ? 2 : 1;
  return widths.flatMap(width => Array.from({ length: count }, (_, index) => ({
    width, index, routes: paths.filter((_, i) => i % count === index),
  })));
}

type Inventory = { width: number; anchors: Map<string, string[]> };

export function verifyViews(
  paths: string[], widths: number[], shards: Inventory[], targets: Set<string>,
) {
  const expected = new Set(paths);
  assert.equal(expected.size, paths.length, 'Duplicate manifest URL');
  const byWidth = new Map(widths.map(width => [width, new Map<string, string[]>()]));
  for (const shard of shards) {
    const all = byWidth.get(shard.width);
    assert(all, 'Unexpected viewport ' + shard.width);
    for (const [url, ids] of shard.anchors) {
      assert(expected.has(url), 'Unexpected page ' + url);
      assert(!all.has(url), 'Duplicate page ' + url + ' at ' + shard.width);
      all.set(url, ids);
    }
  }
  for (const [width, all] of byWidth) {
    assert.equal(all.size, expected.size, 'Incomplete pages at width ' + width);
    for (const target of targets) {
      const [url, id] = target.split('#');
      assert(all.get(url)?.includes(decodeURIComponent(id)), 'Unknown fragment ' + target + ' at ' + width);
    }
  }
}
