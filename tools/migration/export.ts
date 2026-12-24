import type { Archive } from '../../schemas/archive';
import { baseline } from '../archive';
import { parseLibrary, digest, snapshot, expected } from './parse';
import { consolidate } from './consolidate';
import { audit } from './audit';
import { measurements } from './measurements';
import { restoreSource } from './restore';

const unique = (values: string[]) => new Set(values).size;
const jsonl = (rows: unknown[]) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';
const pretty = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const original = 'https://github.com/retroSoC/material/blob/' + baseline + '/info.md';

export function compileLibrary(input: string, preview: Archive) {
  const library = parseLibrary(input);
  if (library.sha256 !== snapshot) {
    throw new Error(
      'info.md has changed. Reconcile the source diff and the reviewed line pointers before changing the snapshot. No files written.',
    );
  }
  const catalog = consolidate(library, preview);
  const { records, entries, sources } = catalog;
  const byId = new Map(records.map((r) => [r.id, r]));
  const links = new Map(entries.map((e) => [e.id, e]));
  const observations = measurements(catalog);
  const review = audit(library, catalog, preview);
  const counts = Object.fromEntries(
    Object.keys(expected).map((kind) => [kind, records.filter((r) => r.kind === kind).length]),
  );
  for (const [kind, target] of Object.entries(expected)) {
    if (counts[kind] !== target) throw new Error(`${kind}: expected ${target}, found ${counts[kind]}`);
  }
  if (unique(records.map((r) => r.id)) !== records.length) throw new Error('duplicate record ID');
  for (const r of records) {
    if (!r.targets.length || !r.targets.every((t) => links.get(t)?.records.includes(r.id)))
      throw new Error('broken mapping at ' + r.start);
    if (r.kind !== 'account' && !r.sources.length) throw new Error('no source at ' + r.start);
  }
  for (const m of observations) {
    if (!links.get(m.target)?.records.includes(m.record)) throw new Error('orphan measurement ' + m.id);
  }
  const recordLines = records.reduce((n, r) => n + r.end - r.start + 1, 0);
  const structure = library.notes.filter((n) =>
    ['heading', 'blank', 'divider', 'columns'].includes(n.kind),
  ).length;
  const heat = library.notes.filter((n) => n.kind === 'heat');
  const heatCells = heat.reduce((n, r) => n + Object.keys(r.cells!).length - 1, 0);
  if (
    recordLines !== 1617 ||
    library.notes.length - structure !== 57 ||
    heatCells !== 40 ||
    structure !== 454
  ) {
    throw new Error('unexpected document structure');
  }
  const entryCounts = Object.fromEntries(
    ['topic', 'identity', 'run', 'material'].map((type) => [
      type,
      entries.filter((e) => e.type === type).length,
    ]),
  );
  const refs = records.reduce((n, r) => n + r.sources.length, 0);
  const merges = entries.filter((e) => e.records.length > 1);
  const splits = records.filter((r) => r.targets.length > 1);
  const checks = Object.fromEntries(
    ['hold', 'gap', 'explained'].map((k) => [k, review.issues.filter((i) => i.status === k).length]),
  );

  const issues = review.issues.map((i) => ({
    ...i,
    id: i.code + '-' + i.lines.join('-'),
    records: records.filter((r) => i.lines.some((line) => line >= r.start && line <= r.end)).map((r) => r.id),
  }));
  const issueIds = (id: string) => issues.filter((i) => i.records.includes(id)).map((i) => i.id);
  const artifacts: Record<string, string> = {};
  const dir = 'data/library/';
  for (const kind of Object.keys(expected)) {
    artifacts[dir + kind + '.jsonl'] = jsonl(
      records.filter((r) => r.kind === kind).map((r) => ({ ...r, issues: issueIds(r.id) })),
    );
  }
  artifacts[dir + 'sources.jsonl'] = jsonl(sources);
  artifacts[dir + 'entries.jsonl'] = jsonl(
    entries.map((e) => ({
      ...e,
      measures: observations.filter((m) => m.target === e.id).map((m) => m.id),
      holds: issues
        .filter((i) => i.status === 'hold' && i.records.some((r) => e.records.includes(r)))
        .map((i) => i.id),
    })),
  );
  artifacts[dir + 'measurements.jsonl'] = jsonl(
    observations.map((m) => ({
      ...m,
      holds: issues
        .filter(
          (i) =>
            i.status === 'hold' &&
            i.records.includes(m.record) &&
            ((i.field === 'designs' && m.field === 'designs') ||
              (i.field === 'coreCount' && m.field === 'declared-osoc')),
        )
        .map((i) => i.id),
    })),
  );
  artifacts[dir + 'context.jsonl'] = jsonl(library.notes);
  artifacts[dir + 'review.json'] = pretty({ ...review, issues });
  const ledger = ['start\tend\tkind\trowId\ttargets\tissues\tsha256'];
  for (const span of [...records, ...library.notes].sort((a, b) => a.start - b.start)) {
    const id = 'id' in span ? span.id : 'context-' + span.start;
    const targets = 'targets' in span ? span.targets : ['context.jsonl'];
    const flags = issues
      .filter((i) => i.lines.some((line) => line >= span.start && line <= span.end))
      .map((i) => i.id);
    ledger.push(
      [span.start, span.end, span.kind, id, targets.join(','), flags.join(','), span.hash].join('\t'),
    );
  }
  artifacts[dir + 'mapping.tsv'] = ledger.join('\n') + '\n';
  if (digest(restoreSource(artifacts)) !== library.sha256) throw new Error('round-trip hash mismatch');
  const manifest = {
    format: 1,
    path: 'info.md',
    commit: baseline,
    sha256: library.sha256,
    lineEndings: 'LF',
    roundTrip: 'identical',
    collection: library.collection,
    publication: 'editorial-only',
    coverage: {
      total: library.lineCount,
      recordLines,
      supplement: library.notes.length - structure,
      structure,
      heatCells,
    },
    records: records.length,
    counts,
    entries: entries.length,
    entryCounts,
    merged: merges.length,
    split: splits.length,
    sourceRefs: refs,
    distinctSources: sources.length,
    sharedSources: sources.filter((s) => s.records.length > 1).length,
    measurements: observations.length,
    checks,
    nearMatches: review.candidates.length,
    files: Object.fromEntries(
      Object.entries(artifacts).map(([file, body]) => [file.slice(dir.length), digest(body)]),
    ),
  };
  artifacts[dir + 'manifest.json'] = pretty(manifest);

  const lines = (numbers: number[]) => numbers.map((n) => `[${n}](${original}#L${n})`).join('、');
  const spanList = (ids: string[]) => lines(ids.map((id) => byId.get(id)!.start));
  const report = [
    '# 素材迁移核对报告',
    '',
    `[原始素材](${original}) 共 ${library.lineCount} 行，715 条记录逐条入库。共建立 **${entries.length} 条编辑索引**，包含事件主题、人物机构、批次及尚未归入主题的独立素材，不能作为独立事件或公开文章数量。`,
    '',
    '[逐行对照表](../data/library/mapping.tsv) · [结构化索引](../data/library/entries.jsonl) · [机器可读核查结果](../data/library/review.json) · [复现说明](migration.md)',
    '',
    '## 覆盖范围',
    '',
    '| 原始内容 | 条数 | 迁移结果 |',
    '| --- | ---: | --- |',
    ...Object.entries({
      milestone: '里程碑',
      detail: '详细素材',
      metric: '量化记录',
      tapeout: '流片批次',
      account: '人物与组织索引',
    }).map(([kind, name]) => `| ${name} | ${counts[kind]} | [${kind}.jsonl](../data/library/${kind}.jsonl) |`),
    '',
    `主记录占 ${recordLines} 行。另有 ${manifest.coverage.supplement} 行说明与补充内容、${structure} 行标题及格式。每行仅归入一个原始片段，未遗漏或重叠。用结构化字段反向生成原文后，统一为 LF 换行的 SHA-256 与基准一致。保留 [40 个定性热度单元格及全部说明](../data/library/context.jsonl)。`,
    '',
    `${refs} 次来源引用（含 33 个批次继承的表头来源）归入 [${sources.length} 个来源](../data/library/sources.jsonl)。其中 ${manifest.sharedSources} 个被多条记录引用。同一网址可以支持不同事件。`,
    '',
    `索引由 ${entryCounts.topic} 个主题、${entryCounts.identity} 个人物或组织索引项、${entryCounts.run} 个批次和 ${entryCounts.material} 条独立素材组成。${merges.length} 项关联多个出处，${splits.length} 条原文对应多个目标。各条原文及其地区、说明和来源均保留。`,
    '',
    `[${observations.length} 项结构化观测](../data/library/measurements.jsonl)包含日期、数量和带限定词的统计。批次表共完成 ${review.comparisons} 次设计数交叉检查。TT01 只计一次，Chipathon 2023 的四处地区报道共用一条队伍统计。`,
    '',
    '## 核查结果',
    '',
    `按原文对照，在 ${review.checkedPosts} 条带日期的社交来源引用上检查时间口径。对 ID 换算出的日期只作提示。暂停采用的字段有 ${checks.hold} 项，资料缺口有 ${checks.gap} 项，已辨明的口径差异有 ${checks.explained} 项。未对所有外链重新取证。`,
    '',
  ];
  for (const [status, label] of Object.entries({
    hold: '暂不采用的字段',
    gap: '缺失或有限的证据',
    explained: '可以区分的口径',
  })) {
    report.push('### ' + label, '', '| 原文行 | 发现 | 处理方式 |', '| --- | --- | --- |');
    for (const i of issues.filter((i) => i.status === status))
      report.push(`| ${lines(i.lines)} | ${i.finding} | ${i.action} |`);
    report.push('');
  }
  report.push(
    '## 近似文本复查',
    '',
    '以下记录经过中文及拉丁文字三元组比对，达到相似度阈值，但未归入同一项。保留独立来源。',
    '',
    '| 原文行 | 相似度 | 保留原因 |',
    '| --- | ---: | --- |',
    ...review.candidates.map((p) => `| ${lines(p.lines)} | ${p.score} | ${p.decision ?? '待复核'} |`),
    '',
    '## 多条原文归入同一项',
    '',
    '| 索引 | 关联行 |',
    '| --- | --- |',
    ...merges.map((e) => `| ${e.label} | ${spanList(e.records)} |`),
    '',
    '## 一条原文涉及多项',
    '',
    '| 原文 | 关联项 |',
    '| --- | --- |',
    ...splits.map((r) => `| ${lines([r.start])} | ${r.targets.map((t) => links.get(t)!.label).join('、')} |`),
  );
  artifacts['docs/migration-report.md'] = report.join('\n') + '\n';
  return { artifacts, manifest };
}
