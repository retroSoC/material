import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import { fixture } from './editorial-fixture';
import { read } from '../tools/editorial/batch';
import { issue, replay, checkDecision, reviewForm } from '../tools/editorial/history';
import { candidates, batchStatus, batchStatuses, prepareReview, recordReview } from '../tools/editorial/review';
import { applyTranslation, translation } from '../tools/editorial/translation';

let f: ReturnType<typeof fixture>;
beforeEach(() => {
  f = fixture();
});
afterEach(() => f.cleanup());
const first = (...names: string[]) => {
  for (const name of names) f.decide(name);
  return issue(undefined, candidates(f.root, replay([]), names, 'First release'));
};

describe('paired translations', () => {
  it('round trips a translated body and title without editing shared facts or granting approval', () => {
    const id = 'xiangshan';
    const before = f.snapshot('yanqihu');
    const file = translation(f.root, id, 'en');
    const packet = parse(read(file));
    expect(packet.context.glossary.some((t: { en: string }) => t.en === 'Yanqihu')).toBe(true);
    packet.target.name = 'XiangShan, first generation';
    packet.target.body = 'Revised English description.';
    writeFileSync(file, stringify(packet));
    applyTranslation(f.root, id, 'en');
    const after = f.snapshot('yanqihu');
    expect(after.wiki[id].zh).toBe(before.wiki[id].zh);
    expect(after.wiki[id].en).toBe(packet.target.body);
    expect(after.data.entities[0].silicon).toEqual(before.data.entities[0].silicon);
    expect(after.data.entities[0].name.en).toBe(packet.target.name);
    expect(() => candidates(f.root, f.state(), ['yanqihu'], 'test')).toThrow('no editorial decision');
  });

  it('refuses stale or edited originals and rejects injected target fields', () => {
    const file = translation(f.root, 'tt01-closes', 'zh');
    const packet = parse(read(file));
    packet.target.on = '2022-09-03';
    writeFileSync(file, stringify(packet));
    expect(() => applyTranslation(f.root, 'tt01-closes', 'zh')).toThrow('unexpected target fields');
    f.change('data/events.yaml', '2022-09-01', '2022-09-02');
    expect(() => applyTranslation(f.root, 'tt01-closes', 'zh')).toThrow('stale translation');
  });

  it('can supply a missing English file without falling back to Chinese', () => {
    const file = f.path('content/wiki/xiangshan/en.md');
    unlinkSync(file);
    expect(() => f.snapshot('yanqihu')).toThrow('xiangshan/en.md');
    const packet = translation(f.root, 'xiangshan', 'en');
    const content = parse(read(packet));
    expect(content.target.body).toBe('');
    content.target.body = 'English version.';
    writeFileSync(packet, stringify(content));
    applyTranslation(f.root, 'xiangshan', 'en');
    expect(readFileSync(file, 'utf8').trim()).toBe('English version.');
  });
});

describe('independent versioned releases', () => {
  it('retains unfinished work on repeat requests and rejects edited review material', () => {
    const file = prepareReview(f.root, f.state(), 'tt01');
    const form = parse(read(file));
    form.review.editor = 'Draft editor';
    writeFileSync(file, stringify(form));
    expect(prepareReview(f.root, f.state(), 'tt01')).toBe(file);
    expect(parse(read(file)).review.editor).toEqual('Draft editor');
    form.copy.data.metrics[0].value++;
    writeFileSync(file, stringify(form));
    expect(() => recordReview(f.root, f.state(), 'tt01')).toThrow('Stale review');
    expect(() => prepareReview(f.root, f.state(), 'tt01')).toThrow('Stale review');
  });

  it('does not let a checked source or incomplete attestation replace an editor', () => {
    const batch = f.snapshot('retrosoc');
    expect(() => checkDecision(batch, 0, reviewForm(batch, 0))).toThrow();
    const receipt = f.decide('retrosoc');
    const social = receipt.evidence.find((s: { id: string }) => s.id === 'tt10-post');
    social.identity = false;
    expect(() => checkDecision(batch, 0, receipt)).toThrow('verify the author');
    social.identity = true;
    social.original = false;
    expect(() => checkDecision(batch, 0, receipt)).toThrow('original source');
    social.original = true;
    receipt.checks.en = false;
    expect(() => checkDecision(batch, 0, receipt)).toThrow('en');
  });

  it('keeps an approved version intact if a selected revision is incomplete', () => {
    const state = replay([first('tt01')]);
    unlinkSync(f.path('content/wiki/tiny-tapeout/en.md'));
    f.decide('yanqihu', 'approve', state);
    expect(() => candidates(f.root, state, ['yanqihu', 'tt01'], 'mixed batch')).toThrow('tiny-tapeout/en.md');
    expect([...state.active.keys()]).toEqual(['tt01']);
    expect(state.wiki['tiny-tapeout'].en).toContain('tiles');
    expect(candidates(f.root, state, ['yanqihu'], 'separate batch').kind).toBe('publish');
  });

  it('keeps pending sources and explicit changes-requested decisions out of releases', () => {
    f.decide('yanqihu', 'changes-requested');
    f.change('data/sources.yaml', 'verification: checked', 'verification: pending');
    expect(() => candidates(f.root, f.state(), ['tt01', 'yanqihu'], 'combined')).toThrow(
      /Evidence pending[\s\S]*changes requested/,
    );
    expect(f.state().active.size).toBe(0);
  });

  it.each([
    ['data/metrics.yaml', 'value: 152', 'value: 153', 'facts'],
    ['data/events.yaml', '2022-09-01', '2022-09-02', 'facts'],
    ['content/wiki/tiny-tapeout/zh.md', '许多', '很多', 'zh'],
    ['content/wiki/tiny-tapeout/en.md', 'tiles', 'areas', 'en'],
    ['editorial/glossary.yaml', 'planned submission', 'proposed entry', 'glossary'],
    ['site/src/lib/i18n.ts', 'Overview', 'Home', 'ui'],
    ['site/src/lib/illustration.ts', 'SKY130', 'changed label', 'ui'],
  ])('invalidates the relevant review version after editing %s', (file, old, value, key) => {
    f.decide('tt01');
    f.change(file, old, value);
    expect(() => candidates(f.root, f.state(), ['tt01'], 'update')).toThrow('stale review (' + key + ')');
    expect(batchStatus(f.root, f.state(), f.select('tt01')).status).toBe('outdated');
  });

  it('does not carry the UI fingerprint or glossary into a later status scan', () => {
    const state = replay([first('tt01')]);
    const scan = () => batchStatuses(f.root, state, [f.select('tt01')])[0].status;
    expect(scan()).toBe('published');
    f.change('site/src/lib/illustration.ts', "'TT10'", "'TT10 changed'");
    expect(scan()).toBe('outdated');
    f.change('site/src/lib/illustration.ts', "'TT10 changed'", "'TT10'");
    expect(scan()).toBe('published');
    f.change('editorial/glossary.yaml', 'Tiny Tapeout', 'Tiny Tapeout revised');
    expect(scan()).toBe('outdated');
  }, 30000);

  it('isolates invalid batches and rereads YAML after each status scan', () => {
    const state = replay([first('tt01', 'yanqihu')]);
    const list = [f.select('tt01'), f.select('yanqihu')];
    const scan = () => batchStatuses(f.root, state, list).map((row) => row.status);
    expect(scan()).toEqual(['published', 'published']);
    f.change('data/metrics.yaml', 'value: 152', 'value: 153');
    expect(scan()).toEqual(['outdated', 'published']);
    f.change('data/events.yaml', 'entity: tiny-tapeout', 'entity: retrosoc');
    expect(scan()).toEqual(['incomplete', 'published']);
    expect(() => f.snapshot('tt01')).toThrow('unknown entities ID');
  });

  it('rejects links to pending entities, without blocking a separate approved batch', () => {
    f.decide('yanqihu');
    f.change('data/events.yaml', 'entity: tiny-tapeout', 'entity: retrosoc');
    expect(() => f.snapshot('tt01')).toThrow('unknown entities ID');
    expect(candidates(f.root, f.state(), ['yanqihu'], 'publish').kind).toBe('publish');
  });

  it('keeps the approved pair until the full revision is reviewed and rejects ledger edits', { timeout: 30000 }, () => {
    const v1 = first('yanqihu');
    const state = replay([v1]);
    f.change('content/wiki/xiangshan/zh.md', '第一代', '首代');
    expect(() => candidates(f.root, state, ['yanqihu'], 'edit')).toThrow('stale review');
    expect(replay([v1]).wiki.xiangshan.zh).toContain('第一代');
    f.decide('yanqihu', 'approve', state);
    const v2 = issue(v1, candidates(f.root, state, ['yanqihu'], 'correct wording'));
    expect(replay([v1, v2]).wiki.xiangshan.zh).toContain('首代');
    expect(() => replay([v2])).toThrow('history');
    v1.action.reason = 'modified';
    expect(() => replay([v1, v2])).toThrow('history');
  });

  it('invalidates a pending batch that references withdrawn shared evidence', () => {
    f.decide('retrosoc');
    const v1 = first('tt01');
    const v2 = issue(v1, {
      kind: 'withdraw',
      target: 'shuttle-list',
      editor: 'Fixture editor',
      reason: 'invalid evidence',
    });
    const state = replay([v1, v2]);
    expect(() => candidates(f.root, state, ['retrosoc'], 'stale approval')).toThrow('stale review');
    f.decide('retrosoc', 'approve', state);
    const corrected = issue(v2, candidates(f.root, state, ['retrosoc'], 'fresh verification'));
    expect(replay([v1, v2, corrected]).active.size).toBe(1);
  });

  it('prevents contradictory shared sources and invalidates old approvals after withdrawal', () => {
    const v1 = first('tt01', 'retrosoc', 'yanqihu');
    const state = replay([v1]);
    // Both Tiny Tapeout batches share one register. The core snapshot is
    // independent of the Yanqihu silicon report and must survive with it.
    expect(state.data.sources.map(s=>s.id).sort()).toEqual([
      'ev81-ef','p12-tt01-dates','p12-yanqihu-design','p90b-retrosoc','p90b-xiangshan-license','pcl-shenzhen','retrosoc-files-p8','retrosoc-license-p8',
      'shuttle-list','tt01-report','tt10-post','xiangshan-docs','xiangshan-layer',
    ]);
    f.change('data/sources.yaml', 'Tiny Tapeout shuttle register', 'Updated register');
    f.decide('tt01', 'approve', state);
    const changed = issue(v1, candidates(f.root, state, ['tt01'], 'revise shared source'));
    expect(() => replay([v1, changed])).toThrow('incompatible shared versions');
    const withdrawal = issue(v1, {
      kind: 'withdraw',
      target: 'shuttle-list',
      editor: 'Fixture editor',
      reason: 'invalid evidence',
    });
    const after = replay([v1, withdrawal]);
    expect([...after.active.keys()]).toEqual(['yanqihu']);
    expect(after.data.sources.map(s=>s.id).sort()).toEqual(['p12-yanqihu-design','p90b-xiangshan-license','pcl-shenzhen','xiangshan-docs','xiangshan-layer']);
    expect(() => candidates(f.root, after, ['tt01'], 'reuse')).toThrow('stale review');
  });
});

describe('effective site-wide interface', () => {
  it('requires a reviewed UI and preserves all per-batch content checks', () => {
    const log = [first('yanqihu')];
    const original = replay(log);
    f.change('site/src/lib/i18n.ts', 'Overview', 'Archive home');
    expect(batchStatus(f.root, original, f.select('yanqihu')).status).toBe('outdated');
    f.decide('tt01', 'approve', original);
    const next = issue(log[0], candidates(f.root, original, ['tt01'], 'Review revised interface'));
    const live = replay([...log, next]);
    expect(live.approvedUI).not.toBe(original.approvedUI);
    expect(batchStatus(f.root, live, f.select('yanqihu')).status).toBe('published');
    expect(() => candidates(f.root, live, ['yanqihu'], 'No silent reuse')).toThrow(/stale review/);
    f.change('data/events.yaml', "on: '2021-07'", "on: '2021-08'");
    expect(batchStatus(f.root, live, f.select('yanqihu')).status).toBe('outdated');
  });
});
