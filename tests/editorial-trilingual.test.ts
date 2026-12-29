import { unlinkSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { read, revisions } from '../tools/editorial/batch';
import { checkDecision, history, issue, replay } from '../tools/editorial/history';
import { batchStatus, candidates, prepareReview } from '../tools/editorial/review';
import { applyTranslation, translation } from '../tools/editorial/translation';
import { fixture } from './editorial-fixture';

it('replays the exact historical chain and requires an atomic upgrade even when skipping over the trilingual era', () => {
  const f = fixture({ withHistory: true });
  try {
    const log = history(f.root).slice(0, 97);
    const before = replay(log);
    expect(before.last?.id).toBe('0cdaacd5964d616810ce810550eb0b8882744bb0fb529d788500f863abcc0027');
    expect(before.legacy).toBe(true);
    expect(Object.keys(before.wiki['tiny-tapeout']).sort()).toEqual(['en', 'zh']);
    const previous = before.active.get('tt01')!;
    expect(() => checkDecision(f.snapshot('tt01'), 96, previous.review)).toThrow('stale review (zh-tw)');
    expect(() => issue(before.last, log.at(-1)!.action)).toThrow(/zh-tw/);

    const names = f.decideAll(before);
    expect(() => candidates(f.root, before, ['tt01'], 'Partial migration')).toThrow('every active batch');
    const change = candidates(f.root, before, names, 'Isolated migration rehearsal');
    const current = replay([...log, issue(before.last, change)]);
    expect(current.legacy).toBe(false);
    expect(current.wiki['tiny-tapeout']['zh-tw']).toContain('晶片');
    expect(current.active.size).toBe(names.length);
    for (const { review } of current.active.values()) {
      expect(review.checks).toMatchObject({ 'zh-tw': true });
      expect(review.versions).toMatchObject({ 'zh-tw': expect.stringMatching(/^[a-f0-9]{64}$/) });
    }
    expect(replay(log).last?.id).toBe(before.last?.id);
  } finally {
    f.cleanup();
  }
}, 90000);

it('keeps Taiwan translation work isolated, including a stage, place note and contribution', () => {
  const f = fixture();
  try {
    for (const [batch, id, field] of [
      ['tt01', 'tt01', 'progress.submitted'],
      ['tt01', 'tt01-opens', 'placeReview.note'],
      ['open-processes', 'tt-sdr-demo', 'role.sylvain-munaut'],
      ['tt01', 'tiny-tapeout', 'body'],
    ]) {
      const before = revisions(f.snapshot(batch));
      const path = translation(f.root, id, 'zh-tw');
      const work = parse(read(path));
      expect(work.context.from).toBe('zh');
      expect(work.context.source[field]).toBeTruthy();
      expect(work.context.reference.en[field]).toBeTruthy();
      expect(work.context.glossary.some((term: { 'zh-tw': string }) => term['zh-tw'] === '投片')).toBe(true);
      work.target[field] += ' 校對。';
      writeFileSync(path, stringify(work));
      applyTranslation(f.root, id, 'zh-tw');
      const after = revisions(f.snapshot(batch));
      expect(after['zh-tw']).not.toBe(before['zh-tw']);
      expect({ ...after, 'zh-tw': before['zh-tw'] }).toEqual(before);
    }
    const work = translation(f.root, 'tiny-tapeout', 'zh-tw');
    const packet = parse(read(work));
    packet.target.body = '過期譯文';
    writeFileSync(work, stringify(packet));
    f.change('content/wiki/tiny-tapeout/zh.md', '许多', '很多');
    expect(() => applyTranslation(f.root, 'tiny-tapeout', 'zh-tw')).toThrow('stale translation');
    expect(read(f.path('content/wiki/tiny-tapeout/zh-tw.md'))).toContain('校對。');
  } finally {
    f.cleanup();
  }
}, 30000);

it('requires the third column and its attestation, and rejects later translation edits', () => {
  const f = fixture();
  try {
    const start = f.state();
    prepareReview(f.root, start, 'tt01');
    const proof = read(f.path('.cache/editorial/tt01.md'));
    expect(proof).toContain('简体中文 | 繁體中文（臺灣） | English');
    expect(proof).toContain('投稿專案數');
    const receipt = f.decide('tt01');
    receipt.checks['zh-tw'] = false;
    expect(() => checkDecision(f.snapshot('tt01'), 0, receipt)).toThrow('missing editorial checks: zh-tw');
    f.change('content/wiki/tiny-tapeout/zh-tw.md', '晶片', '測試晶片');
    expect(() => candidates(f.root, start, ['tt01'], 'Changed translation')).toThrow('stale review (zh-tw)');
    unlinkSync(f.path('content/wiki/tiny-tapeout/zh-tw.md'));
    expect(batchStatus(f.root, start, f.select('tt01')).status).toBe('incomplete');
    expect(() => candidates(f.root, start, ['tt01'], 'Missing translation')).toThrow('tiny-tapeout/zh-tw.md');
  } finally {
    f.cleanup();
  }
}, 30000);
