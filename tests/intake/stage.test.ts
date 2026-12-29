import { expect, it } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { digest } from '../../tools/editorial/batch';
import { batchFacts } from '../../tools/intake/facts';
import { editorialContext } from '../../tools/intake/work-order';
import { observation } from '../../tools/intake/collect';
import { applyBatch, emptyState, saveState } from '../../tools/intake/state';
import { proposal, proposedFiles } from '../../tools/intake/stage';

it('limits a supported story to a new source, event, report and explicit batch closure', () => {
  const dir = mkdtempSync(join(tmpdir(), 'intake-test-'));
  try {
    const state = emptyState();
    const row = observation(
      {
        feed: 'yosys-releases',
        nativeId: '9',
        prerelease: false,
        title: 'Yosys v91.0',
        language: 'en',
        url: 'https://github.com/YosysHQ/yosys/releases/tag/v91.0',
        published: '2026-01-01',
      },
      'example',
    );
    applyBatch(state, row.feed, { rows: [row], holds: [] }, new Date().toISOString());
    saveState(dir, state);
    const context = editorialContext(dir);
    const facts = batchFacts(context.groups, ...context.baseline);
    const record = facts.records[0];
    const pair = { zh: '样例', 'zh-tw': '範例', en: 'Example', ja: '例' };
    const draft = {
      revision: context.baseline[0],
      drafts: [{ group: record.group, version: record.version, title: pair, summary: pair, review: pair }],
    };
    const save = (suffix: string, obj: unknown) =>
      writeFileSync(join(dir, 'trial' + suffix + '.yaml'), JSON.stringify(obj));
    const decision = {
      author: 'YosysHQ',
      grade: 'S',
      consultDate: '2026-01-02',
      sourceName: pair,
      subject: 'yosys',
      eventTitle: pair,
      eventSummary: pair,
      kind: 'release',
      originalChecked: true,
      safeForPublicReview: true,
      resolution: 'Reviewed',
    };
    function stage(changes: object = {}) {
      save('', draft);
      save('.facts', facts);
      save('.proposal', { ...decision, facts: digest(facts), proofs: digest(draft), ...changes });
      return proposal(dir, 'trial', context);
    }
    expect(() => stage()).toThrow('Unresolved');
    record.claims[0].confidence = 'supported';
    const entry = context.groups[0].entries[0];
    delete entry.prerelease;
    expect(() => stage()).toThrow();
    entry.prerelease = false;
    entry.nativeId = 'not-a-release';
    expect(() => stage()).toThrow();
    entry.nativeId = '9';
    const plan = stage();
    const files = proposedFiles(plan, () => '- id: demo');
    expect(Object.keys(files)).toHaveLength(4);
    expect(plan.selection.records).toContain('yosys-guide');
    expect(plan.related).toContain('eda-history');
    expect(plan.event.on).toBe('2026-01-01');
    expect(plan.news.events).toEqual([plan.event.id]);
    expect(plan.source.name['zh-tw']).toBe('範例');
    expect(plan.event.title['zh-tw']).toBe('範例');
    expect(plan.news.summary['zh-tw']).toBe('範例');
    expect(plan.source.name.ja).toBe('例');
    expect(plan.event.title.ja).toBe('例');
    expect(plan.news.summary.ja).toBe('例');
    expect(JSON.stringify(plan.records)).not.toContain('resolution');
    for (const patch of [
      { sourceName: { zh: '样例', en: 'Example' } },
      { eventTitle: { ...pair, 'zh-tw': ' ' } },
      { eventTitle: { ...pair, ja: ' ' } },
      { eventSummary: { zh: '样例', 'zh-tw': '範例', en: 'Example' } },
      { subject: 'xiangshan' },
      { safeForPublicReview: false },
      { proofs: 'f'.repeat(64) },
      { kind: 'return' },
      { grade: 'B' },
    ])
      expect(() => stage(patch)).toThrow();
    record.claims[0].confidence = 'conflict';
    expect(() => stage()).toThrow('Unresolved');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30000);
