import { mkdtempSync, writeFileSync, rmSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { registrySchema } from '../../schemas/intake';
import { offset, tick } from './operations';
import { readState, runCollection, withState } from './state';
import { sources } from './registry';
import type { Read } from './http';

// Exercise the same lock, scheduler, adapters and checkpoint paths with a
// synthetic clock and mock responses. No real schedule or external requests.
export async function rehearse() {
  const dir = mkdtempSync(join(tmpdir(), 'material-intake-'));
  const feeds = registrySchema.parse(
    sources()
      .filter((f) => ['lowrisc-news', 'yosys-releases'].includes(f.id))
      .map((f) => ({ ...f, enabled: true, interval: 'daily', pauseAfter: 3 })),
  );
  assert.equal(feeds.length, 2);
  const low = feeds.find((f) => f.id === 'lowrisc-news')!;
  const origin = '2026-01-01';
  let day = 0,
    requests = 0;
  const read: Read = async (url) => {
    requests++;
    if (url === low.url) {
      if (day >= 2 && day <= 4) throw Error('simulated outage');
      const items = Array.from(
        { length: day + 1 },
        (_, i) =>
          '<item><title>Workshop ' +
          i +
          '</title><link>https://lowrisc.org/news/demo-' +
          i +
          '/</link><guid>demo-' +
          i +
          '</guid><pubDate>' +
          offset(origin, i) +
          '</pubDate></item>',
      );
      return { text: '<rss><channel>' + items.join('') + '</channel></rss>' };
    }
    assert(url.startsWith('https://api.github.com/repos/YosysHQ/yosys/releases?'));
    return {
      text: JSON.stringify([
        {
          id: 1,
          draft: false,
          prerelease: false,
          tag_name: 'v90.0',
          name: 'Synthetic release',
          published_at: origin + 'T00:00:00Z',
          html_url: 'https://github.com/YosysHQ/yosys/releases/tag/v90.0',
          body: 'Fixture',
        },
      ]),
    };
  };
  const records = [];
  try {
    assert.equal(
      (await tick(dir, feeds, read, new Date('2025-12-31T23:59:59Z'), true)).summary.reason,
      'before-window',
    );
    for (day = 0; day < 14; day++) {
      const date = offset(origin, day);
      const now = new Date(date + 'T00:00:00Z');
      if (day === 6) {
        // No tick. A later run must detect the gap and backfill it.
        continue;
      }
      if (day === 7) {
        writeFileSync(join(dir, 'STOP'), '');
        assert.equal((await tick(dir, feeds, read, now, true, undefined, 'drill')).summary.reason, 'paused');
        unlinkSync(join(dir, 'STOP'));
      }
      if (day === 8) {
        await assert.rejects(
          withState(dir, false, async (state, save) => {
            await runCollection([low], { since: date, until: date }, read, state, save, {
              dryRun: false,
              now: now.toISOString(),
            });
            throw Error('simulated interruption');
          }),
          /simulated interruption/,
        );
      }
      const result = await tick(dir, feeds, read, now, true, undefined, 'drill');
      assert(result.run);
      assert.equal(
        (await tick(dir, feeds, read, now, true, undefined, 'drill')).summary.reason,
        'already-recorded',
      );
      const lowResult = result.run.sources.find((s) => s.feed === low.id)!;
      if (day >= 2 && day <= 4) assert.equal(lowResult.result, 'failed');
      if (day === 5) {
        assert.equal(lowResult.result, 'paused');
        const resumed = await withState(dir, false, async (state, save) =>
          runCollection([low], result.summary.window, read, state, save, {
            dryRun: false,
            resume: true,
            now: now.toISOString(),
          }),
        );
        assert.equal(resumed.sources[0].added, 4);
      }
      if (day === 7) assert.deepEqual(result.summary.missing, [offset(origin, 6)]);
      if (day === 8) assert.equal(lowResult.added, 0);
      records.push({ date, low: lowResult.result, missing: result.summary.missing });
    }
    const candidates = Object.values(readState(dir).candidates);
    assert.equal(candidates.length, 15);
    assert(candidates.every((c) => c.revisions.length === 1));
    return {
      mode: 'simulation',
      naturalRuns: 0,
      days: 14,
      expected: 15,
      found: candidates.length,
      requests,
      records,
    };
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}
