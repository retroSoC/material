import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, it } from 'vitest';
import { digest } from '../../tools/editorial/batch';
import { history } from '../../tools/editorial/history';
import { batchFacts } from '../../tools/intake/facts';
import { observation } from '../../tools/intake/collect';
import { applyBatch, emptyState, saveState } from '../../tools/intake/state';
import { editorialContext } from '../../tools/intake/work-order';
import { applyProposal, proposal, proposedFiles } from '../../tools/intake/stage';
import { decide } from '../../tools/intake/triage';
import { analyze, referenceData } from '../../tools/intake/match';

it('prepares local-only release and linked-report diffs against edition 66', { timeout: 45000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'material-local-diff-'));
  try {
    const prior = history('.').slice(0, 66);
    const refs = referenceData();
    const baseline = editorialContext(dir, prior);
    refs.archive = baseline.edition.data;
    refs.revision = 66;
    const s = emptyState();
    const release = observation(
      {
        feed: 'librelane-releases',
        nativeId: '496476628',
        language: 'en',
        title: '3.1.1',
        prerelease: false,
        published: '2026-12-24',
        url: 'https://github.com/librelane/librelane/releases/tag/3.1.1',
      },
      'fixture',
    );
    const article = observation(
      {
        feed: 'ecos-cn',
        nativeId: 'https://openecos.com/news/20251020_icsprout55_pdk_release/',
        url: 'https://openecos.com/news/20251020_icsprout55_pdk_release/',
        language: 'zh',
        title: '浙江创芯55nm开源PDK正式发布！',
        published: '2025-10-20',
      },
      'fixture',
    );
    const at = new Date('2026-12-26T00:00:00Z');
    for (const item of [release, article]) {
      const pass = () => applyBatch(s, item.feed, { rows: [item], holds: [] }, at.toISOString());
      expect(pass().added).toBe(1);
      expect(pass()).toEqual({ added: 0, revised: 0 });
    }
    for (const g of analyze(s, refs).groups) {
      const route =
        g.entries[0].feed === 'ecos-cn'
          ? { outcome: 'link-event', event: 'ics55-release' }
          : { outcome: 'new-event' };
      decide(s, { group: g.id, version: g.version, ...route, reason: 'Test linkage', minutes: 1 }, at, refs);
    }
    saveState(dir, s);
    const context = editorialContext(dir, prior);
    const approved = digest(context.edition.data);
    for (const g of context.groups) {
      const linked = g.entries[0].feed === 'ecos-cn';
      const batch = linked ? 'ecos-test' : 'libre-test';
      const save = (suffix: string, value: unknown) =>
        writeFileSync(join(dir, batch + suffix + '.yaml'), JSON.stringify(value));
      const pair = { zh: '样例', 'zh-tw': '範例', en: 'Sample', ja: '例' };
      const proofs = {
        revision: 66,
        drafts: [{ group: g.id, version: g.version, title: pair, summary: pair, review: pair }],
      };
      const facts = batchFacts([g], ...context.baseline);
      const item = facts.records[0];
      const claim = item.claims[0];
      claim.confidence = 'supported';
      if (linked) {
        item.entities = ['ics55'];
        item.topics = ['pdk'];
        item.flags = [];
        claim.locator = 'Announcement, opening paragraph';
        claim.on = '2025-10';
      }
      save('', proofs);
      const stage = (override: object = {}) => {
        save('.facts', facts);
        save('.proposal', {
          author: 'Example',
          grade: 'S',
          consultDate: g.entries[0].published,
          subject: item.entities[0],
          sourceName: pair,
          originalChecked: true,
          safeForPublicReview: true,
          resolution: 'not public',
          facts: digest(facts),
          proofs: digest(proofs),
          ...(linked
            ? { existingEvent: 'ics55-release' }
            : { kind: 'release', eventTitle: pair, eventSummary: pair }),
          ...override,
        });
        return proposal(dir, batch, context);
      };
      const plan = stage();
      expect(plan.localOnly).toBe(true);
      expect(() => applyProposal(plan)).toThrow('Local pilot');
      const files = proposedFiles(plan, () => '- id: test');
      expect(Object.keys(files)).toHaveLength(linked ? 3 : 4);
      expect(JSON.stringify(files)).not.toContain('not public');
      expect(plan.related.length).toBeGreaterThan(0);
      expect(digest(context.edition.data)).toBe(approved);
      expect(() => stage({ originalChecked: false })).toThrow();
      claim.confidence = 'conflict';
      expect(() => stage()).toThrow();
      claim.confidence = 'supported';
      if (linked) {
        expect(files['data/events.yaml']).toBeUndefined();
        expect(plan.selection.records).toEqual(
          expect.arrayContaining(['ics55', 'ics55-release', 'ics55-docs', 'ecos']),
        );
        expect(plan.news.events).toEqual(['ics55-release']);
        expect(plan.event.on).toBe('2025-10');
        expect(plan.source.published).toBe('2025-10-20');
        expect(() => stage({ existingEvent: 'ecos-first-gds' })).toThrow();
        claim.on = '2025-10-20';
        expect(() => stage()).toThrow();
        claim.on = '2025-10';
        stage();
        applyBatch(
          s,
          article.feed,
          { rows: [{ ...article, fingerprint: '2'.repeat(64) }], holds: [] },
          at.toISOString(),
        );
        saveState(dir, s);
        expect(() => proposal(dir, batch, editorialContext(dir, prior))).toThrow(/version changed/);
      } else {
        expect(plan.event.on).toBe('2026-12-24');
        expect(plan.event.entity).toBe('librelane');
        g.entries[0].prerelease = true;
        expect(() => stage()).toThrow();
        g.entries[0].prerelease = false;
        const old = context.prior[0].action;
        if (old.kind !== 'publish') throw Error('Bad fixture');
        const prev = old.batches[0].snapshot.data.sources;
        prev.push(plan.source);
        expect(() => stage()).toThrow('Previous evidence');
        prev.pop();
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
