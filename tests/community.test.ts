import { expect, test } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { publicFiles } from '../tools/editorial/distribution';
import { replayDataset } from '../tools/dataset/replay';
import { writeDataset, fingerprint } from '../tools/dataset/files';
import { library } from '../tools/knowledge/library';
import { createTools } from '../tools/knowledge/tools';
import { advance, feedItems, matches, parseRules } from '../site/src/lib/follows';
import { correctionDraft, parseCorrection, triage } from '../site/src/lib/correction';
import { digest } from '../tools/editorial/batch';
import { history, issue, replay } from '../tools/editorial/history';
import { fixture } from './editorial-fixture';
import { candidates } from '../tools/editorial/review';

test('a report, event and source coalesce across languages and survive a revision jump', { timeout: 30000 }, () => {
  const log = history(process.cwd()).slice(0, 64);
  const data = replay(log).data;
  const rules = parseRules([{ project: 'yosys', topic: 'eda' }, { project: 'yosys', topic: '' }]);
  const zh = feedItems(data, 'zh', digest);
  const en = feedItems(data, 'en', digest);
  const target = 'yosys-072-news';
  const prior = advance(undefined, 62, zh.filter((r) => r.id !== target), rules);
  const added = advance(prior, 64, en, rules);
  expect(added.updates.added).toEqual([target]);
  expect(advance(added, 64, zh, rules)).toEqual(added);
  expect(advance(added, 65, zh, rules).updates.added).toEqual([target]);
  expect(() => advance(added, 63, zh, rules)).toThrow(/Older/);
  expect(en.some((r) => r.id === 'yosys-072-release')).toBe(false);
  const mixed = { ...zh[0], conditions: [{ projects: ['yosys'], topics: [] }, { projects: [], topics: ['eda'] }] };
  expect(matches(mixed, [rules[0]])).toBe(false);
  expect(() => parseRules([{ project: '../draft', topic: '' }])).toThrow();
  expect(parseRules([rules[0],rules[0]])).toHaveLength(1);
});

test('a correction needs review, updates linked coverage and drops withdrawn details', { timeout: 30000 }, () => {
  const f = fixture();
  try {
    f.decide('tt01');
    const first = issue(undefined, candidates(f.root, f.state(), ['tt01'], 'Test'));
    const original = replay([first]);
    const src = original.data.sources.find((s) => s.id === 'tt01-report')!;
    const c = parseCorrection({ id: 'tt01-opens', revision: 1, source: src.url,
      suggestion: 'Check the wording', evidence: 'https://example.org/evidence' });
    const seen = new Set<string>();
    expect(correctionDraft(c)).toContain(JSON.stringify(c));
    expect(triage(c, 1, [src.url], seen)).toBe('needs-editor');
    expect(triage({ ...c, evidence: c.evidence + '#section' }, 1, [src.url], seen)).toBe('duplicate');
    expect(triage(c, 1, [], seen)).toBe('return-for-revision');
    expect(triage(c, 2, [src.url], seen)).toBe('return-for-revision');
    for (const evidence of ['javascript:alert(1)', 'https://a:b@example.org', 'file:///home'])
      expect(() => parseCorrection({ ...c, evidence })).toThrow();
    const rules = [{ project:'tiny-tapeout', topic:'' }];
    const initial = advance(undefined, 1, feedItems(original.data, 'en', digest), rules);
    f.change('data/sources.yaml', src.url, 'https://example.org/updated');
    expect(() => candidates(f.root, original, ['tt01'], 'Unsigned')).toThrow();
    f.decide('tt01', 'changes-requested', original);
    expect(() => candidates(f.root, original, ['tt01'], 'Rejected')).toThrow();
    f.decide('tt01', 'approve', original);
    const second = issue(first, candidates(f.root, original, ['tt01'], 'Reviewed'));
    const corrected = replay([first, second]);
    const refreshed = advance(initial, 2, feedItems(corrected.data, 'zh', digest), rules);
    expect(refreshed.updates.corrected).toEqual(['tt01-on-mpw7']);
    const third = issue(second, { kind:'withdraw', target:src.id, editor:'Test', reason:'Test withdrawal' });
    const state = replay([first, second, third]);
    const removed = advance(refreshed, 3, feedItems(state.data, 'en', digest), rules);
    expect(removed.updates).toEqual({ added:[], corrected:[], withdrawn:['tt01-on-mpw7'] });
    expect(removed.seen).toEqual({});
    expect(JSON.stringify(removed)).not.toContain(src.url);

    // Each version has a fresh public directory. Simulate an interrupted copy,
    // a live switch and an attempted rollback to the superseded package.
    function build(log: typeof first[]) {
      const out = f.path('stage-' + log.length);
      const api = join(out, 'api/v1');
      const snapshot = replayDataset(log);
      publicFiles(out, snapshot.edition, [], log);
      writeDataset(api, snapshot, log, '/material', readFileSync(join(api, 'archive.json'), 'utf8'));
      const bytes = readFileSync(join(api, 'editions.json'));
      return { api, pin: { revision: log.length, sha256: fingerprint(bytes).sha256 }, bytes };
    }
    const prior = build([first]);
    const fixed = build([first, second]);
    const latest = build([first, second, third]);
    const initialClient = createTools(library(prior.api, prior.pin));
    expect(initialClient.call('get_evidence', {id:c.id})).toMatchObject({
      evidence: expect.arrayContaining([expect.objectContaining({ url:src.url })]),
    });
    const file = join(fixed.api, 'editions/2/archive.json');
    const full = readFileSync(file);
    writeFileSync(file, full.subarray(0, 50));
    expect(() => library(fixed.api, fixed.pin)).toThrow(/Integrity/);
    writeFileSync(file, full);
    const fixedClient = createTools(library(fixed.api, fixed.pin));
    expect(fixedClient.call('ask', {question:'When did TT01 close?',lang:'en'})).toMatchObject({
      status:'answered', claims:[{ evidence: expect.arrayContaining([expect.objectContaining({
        url:'https://example.org/updated',
      })]) }],
    });
    writeFileSync(join(fixed.api, 'editions.json'), latest.bytes);
    expect(() => fixedClient.call('search', {query:'TT01'})).toThrow(/changed/);
    expect(() => library(prior.api, latest.pin)).toThrow(/changed/);
    const live = createTools(library(latest.api, latest.pin));
    expect(live.call('search', {query:'TT01'})).toMatchObject({total:0});
    expect(live.call('ask', {question:'TT01 何时开放投稿？'})).toMatchObject({status:'insufficient'});
    expect(() => live.call('get_evidence', {id:c.id})).toThrow(/unavailable/);
    expect(() => live.call('get_record', {id:c.id})).toThrow(/unavailable/);
  } finally { f.cleanup(); }
});
