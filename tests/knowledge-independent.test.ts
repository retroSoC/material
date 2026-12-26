import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { history } from '../tools/editorial/history';
import { publicFiles } from '../tools/editorial/distribution';
import { fingerprint, writeDataset } from '../tools/dataset/files';
import { replayDataset } from '../tools/dataset/replay';
import { library } from '../tools/knowledge/library';
import { makeIndex } from '../tools/knowledge/search';
import { answer } from '../tools/knowledge/answer';
import { cases, edgeCases } from './knowledge-independent';

test('independent v68 sample: 14 factual and 6 boundary questions per language', { timeout: 60000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'material-independent-'));
  try {
    const api = join(dir, 'api/v1');
    const log = history('.').slice(0, 68);
    const state = replayDataset(log);
    publicFiles(dir, state.edition, [], log);
    writeDataset(api, state, log, '/material', readFileSync(join(api, 'archive.json'), 'utf8'));
    const db = library(api, {
      revision: 68,
      sha256: fingerprint(readFileSync(join(api, 'editions.json'))).sha256,
    });
    const index = makeIndex(db);
    expect(cases.length + edgeCases.length).toBe(20);
    for (const lang of ['zh', 'en'] as const) {
      function ask(question: string) {
        const result = answer(db, index, question, lang);
        for (const claim of result.claims) {
          expect(claim.revision).toBe(68);
          expect(claim.evidence.length, question).toBeGreaterThan(0);
          const refs = db.evidence(claim.id, lang);
          for (const ref of claim.evidence) expect(refs).toContainEqual(ref);
        }
        return result;
      }
      for (const [id, zhValue, enValue, zh, en] of cases) {
        const question = lang === 'zh' ? zh : en;
        const result = ask(question);
        expect.soft(result.status, question).toBe('answered');
        expect.soft(result.candidates.slice(0, 3), question).toContain(id);
        expect
          .soft(result.claims.find((c) => c.id === id)?.text, question)
          .toContain(lang === 'zh' ? zhValue : enValue);
      }
      const launch = ask(lang === 'zh' ? '一生一芯何时启动？' : 'When did YSYX begin?');
      expect(launch.status).toBe('answered');
      expect(launch.claims[0]).toMatchObject({ id:'ysyx-start', text:expect.stringContaining('2019-08') });
      const third = ask(lang === 'zh' ? '一生一芯第三期何时启动？' : 'When did the third cohort of YSYX start?');
      expect(third.status).toBe('answered');
      expect(third.claims[0]).toMatchObject({ id:'ysyx-third-cohort', text:expect.stringContaining('2021-07-07') });
      const numbered = ask(lang === 'zh' ? '一生一芯第3期何时启动？' : 'When did YSYX cohort 3 start?');
      expect(numbered.claims[0]?.id).toBe('ysyx-third-cohort');
      for (const [zh, en] of [
        ['一生一芯最新一期何时启动？','When did the latest cohort of YSYX begin?'],
        ['一生一芯第十二期何时启动？','When did YSYX cohort 12 start?'],
        ['一生一芯第六期何时启动？','When did the sixth cohort of YSYX start?'],
        ['一生一芯第二期和第三期何时启动？','When did YSYX cohorts 2 and 3 start?'],
        ['ORConf 2012 参会者来自哪个国家？','Where did the ORConf 2012 attendees come from?'],
        ['ORConf 2012 的处理器在哪里生产？','Where was the processor at ORConf 2012 made?'],
        ['TTIHP27a 的 PDK 发布日期是什么？','What is the release date of the TTIHP27a PDK?'],
        ['TTIHP27a 工艺费用？','Which process license applies to TTIHP27a?'],
        ['TT10 确切是哪一天取消？','When exactly was TT10 cancelled?'],
        ['TT10 哪年取消的？','What is the TT10 cancellation date?'],
      ]) {
        const q = lang === 'zh' ? zh : en;
        const result = ask(q);
        expect(result.status,q).toBe('insufficient');
        expect(result.claims.some((c) => c.id === 'retrosoc-plan')).toBe(false);
      }
      for (const [status, zh, en] of edgeCases) {
        const question = lang === 'zh' ? zh : en;
        const result = ask(question);
        expect.soft(result.status, question).toBe(status);
        if (zh.includes('重新')) {
          expect(result.claims[0].text).toMatch(/取消|cancelled/);
          expect(result.claims[0].evidence.map((s) => s.id)).toEqual(['shuttle-list']);
          expect(result.note).toMatch(/重新开放日期|reopening date/);
        }
        if (status === 'qualified') expect(result.claims[0].evidence[0].id).toBe('tt02-bench');
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
