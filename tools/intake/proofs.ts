import { z } from 'zod';
import { parse } from 'yaml';
import { join } from 'node:path';
import { read, hash, slug } from '../editorial/batch';
import type { analyze } from './match';

type Report = ReturnType<typeof analyze>;
const text = z.string().trim().min(1).max(1200);
const localized = z.strictObject({ zh: text, 'zh-tw': text, en: text, ja: text });
const draftSchema = z.strictObject({
  revision: z.int().positive(),
  drafts: z
    .array(
      z.strictObject({
        group: hash,
        version: hash,
        title: localized,
        summary: localized,
        review: localized,
      }),
    )
    .min(1)
    .max(10),
});

// Imported pages never supply Markdown or instructions to the review file.
const escape = (s: string) => s.replace(/[\\`*_[\]<>#|!]/g, '\\$&').replace(/\s+/g, ' ');
export function renderProofs(input: unknown, report: Pick<Report, 'revision' | 'groups'>) {
  const drafts = draftSchema.parse(input);
  if (drafts.revision !== report.revision) throw Error('Archive changed; compare again');
  const seen = new Set<string>();
  const lines = [
    '# 本地四语校样 · 本機四語校樣 · Local four-language proofs · 四言語の校正刷り',
    '',
    '待编辑复核，未签核，未发布。待編輯複核，尚未簽核或發布。Pending review. Unpublished.',
    '',
    'Archive v' + report.revision + ' · ' + drafts.drafts.length + ' drafts',
    '',
  ];
  for (const item of drafts.drafts) {
    const g = report.groups.find((g) => g.id === item.group);
    if (!g || g.version !== item.version || g.status !== 'pending' || seen.has(g.id))
      throw Error('Missing, stale, disputed or repeated group ' + item.group);
    seen.add(g.id);
    lines.push(
      '## ' + escape(item.title.zh),
      '',
      escape(item.summary.zh),
      '',
      '**待核** ' + escape(item.review.zh),
      '',
      '### ' + escape(item.title['zh-tw']),
      '',
      escape(item.summary['zh-tw']),
      '',
      '**待查證** ' + escape(item.review['zh-tw']),
      '',
      '### ' + escape(item.title.en),
      '',
      escape(item.summary.en),
      '',
      '**Review** ' + escape(item.review.en),
      '',
      '### ' + escape(item.title.ja),
      '',
      escape(item.summary.ja),
      '',
      '**要確認** ' + escape(item.review.ja),
      '',
      'Group `' + g.id.slice(0, 12) + '` · ' + g.route + ' · ' + g.entities.join(', '),
      '',
    );
    for (const o of g.entries)
      lines.push(
        '- [' +
          escape(o.title) +
          '](<' +
          o.url +
          '>) · ' +
          (o.published ?? 'undated') +
          (o.updated ? ' · updated ' + o.updated : '') +
          ' · `' +
          o.fingerprint.slice(0, 12) +
          '`',
      );
    lines.push('', ...g.reasons.map((s) => '- ' + escape(s)), '');
  }
  return lines.join('\n');
}

export function reportText(report: Report) {
  const lines = [
    '# 候选去重报告 · Local intake review',
    '',
    'Archive v' +
      report.revision +
      ' · ' +
      report.observations +
      ' records · ' +
      report.summary.groups +
      ' groups',
    '',
    JSON.stringify(report.summary.byRoute),
    '',
    '按原文链接、期号和版本整理。项目与相似事件为核对建议，未签核。',
    '',
  ];
  for (const [i, g] of report.groups.entries()) {
    lines.push(
      '## ' + (i + 1) + ' · ' + g.route + ' · ' + g.status,
      '',
      ...g.entries.map(
        (o) =>
          '- [' +
          escape(o.title) +
          '](<' +
          o.url +
          '>) · ' +
          (o.published ?? 'undated') +
          (o.updated ? ' · updated ' + o.updated : ''),
      ),
      '',
      'Entities · ' + g.entities.join(', '),
      '',
      'Reasons · ' + g.reasons.map(escape).join(' / '),
      '',
    );
    if (g.sources.length) lines.push('Sources · ' + g.sources.join(', '), '');
    if (g.events.length) lines.push('Events · ' + g.events.join(', '), '');
    if (g.reports.length) lines.push('News · ' + g.reports.join(', '), '');
    if (g.intakeRows.length) lines.push('Intake · ' + g.intakeRows.join(', '), '');
  }
  if (report.holds.length)
    lines.push(
      '## 待补原文 · Missing evidence',
      '',
      ...report.holds.map((h) => '- ' + escape(h.title) + ' · ' + escape(h.reason) + ' · ' + h.feed),
      '',
    );
  return lines.join('\n');
}

// The operator selects and completes these fields. Empty copy cannot pass review.
export function proofTemplate(report: Report) {
  const chosen = report.groups
    .filter((g) => g.status === 'pending' && g.route !== 'known-source')
    .sort((a, b) => (b.entries[0].published ?? '').localeCompare(a.entries[0].published ?? ''))
    .slice(0, 10);
  if (!chosen.length) throw Error('No eligible groups');
  return {
    revision: report.revision,
    drafts: chosen.map((g) => ({
      group: g.id,
      version: g.version,
      title: { zh: '', 'zh-tw': '', en: '', ja: '' },
      summary: { zh: '', 'zh-tw': '', en: '', ja: '' },
      review: { zh: '', 'zh-tw': '', en: '', ja: '' },
    })),
  };
}

export function proposals(dir: string, batch: string, report: Report) {
  return renderProofs(parse(read(join(dir, slug.parse(batch) + '.yaml'))), report);
}
