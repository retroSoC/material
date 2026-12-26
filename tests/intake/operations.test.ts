import { expect, it } from 'vitest';
import { registrySchema } from '../../schemas/intake';
import { emptyState } from '../../tools/intake/state';
import { rehearse } from '../../tools/intake/drill';
import { schedule } from '../../tools/intake/operations';
import { parse } from 'yaml';
import { read } from '../../tools/editorial/batch';
const feeds = registrySchema.parse(parse(read('editorial/feeds.yaml')));
it('previews a daily +08:00 tick and a weekly overlap without an installed scheduler', () => {
  const before = schedule(new Date('2026-01-04T23:59:59Z'), [], emptyState(), feeds, false);
  const due = schedule(new Date('2026-01-05T00:00:00Z'), [], emptyState(), feeds, false);
  const stale = emptyState();
  stale.sources[feeds[0].id] = { through: '2024-01-01', failures: feeds[0].pauseAfter };
  expect(schedule(new Date('2026-01-06T00:00:00Z'), [], stale, feeds, false).window.since).toBe('2025-12-31');
  expect(before.reason).toBe('before-window');
  expect(due).toMatchObject({
    reason: 'due',
    date: '2026-01-05',
    window: { since: '2025-12-07', until: '2026-01-05' },
  });
  expect(schedule(new Date('2026-01-05T00:00:00Z'), [], emptyState(), feeds, true).reason).toBe('paused');
});
it('keeps simulated interruptions and missed ticks separate from real uptime', async () => {
  const result = await rehearse();
  expect(result).toMatchObject({ naturalRuns: 0, days: 14, expected: 15, found: 15 });
  expect(result.records).toHaveLength(13);
  expect(result.records.filter((d) => d.low === 'failed')).toHaveLength(3);
  expect(result.records.at(-1)?.missing).toEqual(['2026-01-07']);
}, 20000);
