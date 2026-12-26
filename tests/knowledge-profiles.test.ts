import { expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { history } from '../tools/editorial/history';
import { publicFiles } from '../tools/editorial/distribution';
import { fingerprint, writeDataset } from '../tools/dataset/files';
import { replayDataset } from '../tools/dataset/replay';
import { library } from '../tools/knowledge/library';
import { createTools } from '../tools/knowledge/tools';

test('edition 74 distinguishes meetings and record dates from calls and releases', { timeout: 60000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'material-profiles-'));
  try {
    const log = history('.').slice(0,74);
    const state = replayDataset(log);
    const api = join(dir,'api/v1');
    publicFiles(dir,state.edition,[],log);
    writeDataset(api,state,log,'/material',readFileSync(join(api,'archive.json'),'utf8'));
    const sha256 = fingerprint(readFileSync(join(api,'editions.json'))).sha256;
    const { call } = createTools(library(api,{revision:74,sha256}));
    for (const lang of ['zh','en'] as const) {
      const ask = (zh:string,en:string) => call('ask',{lang,question:lang==='zh'?zh:en});
      for (const [zh,en] of [
        ['UMSA 训练营何时开放投稿？','When did UMSA bootcamp open submissions?'],
        ['上海 RISC-V 研讨会何时开放投稿？','When did the Shanghai RISC-V workshop open submissions?'],
        ['RISC-V 芯片何时发布？','When did the RISC-V code become public?'],
        ['RISC-V 处理器何时发布？','When was the RISC-V processor released?'],
        ['RISC-V 源代码何时公开？','When was the RISC-V chip released?'],
        ['Coriolis 何时发布？','When was Coriolis released?'],
        ['Coriolis 首次提交日期？','When was the first Coriolis commit?'],
        ['项目 1291 何时发布？','When was project 1291 released?'],
      ]) expect(ask(zh,en),zh).toMatchObject({status:'insufficient', claims:[]});
      for (const [id,zh,en] of [
        ['rv-vol-one','rv-vol-one','rv-vol-one'],
        ['rv-vol-two-zero','rv-vol-two-zero','rv-vol-two-zero'],
        ['rv-free-isa','rv-free-isa','rv-free-isa'],
        ['riscv-start','RISC-V 项目何时开始？','When did RISC V begin?'],
        ['umsa-sessions','UMSA 训练营何时开始？','When did the UMSA bootcamp start?'],
        ['rv-shanghai','上海 RISC-V 研讨会何时开始？','When did the Shanghai RISC-V workshop begin?'],
        ['coriolis-timing-tests','Coriolis 测试提交日期？','When was the Coriolis test commit?'],
        ['mpw-1291-listing','mpw-1291-listing','mpw-1291-listing'],
        ['ieda-paper','iEDA 论文何时提交？','When was the iEDA paper submitted?'],
      ]) expect(ask(zh,en),zh).toMatchObject({status:'answered',claims:[{id}]});
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
});
