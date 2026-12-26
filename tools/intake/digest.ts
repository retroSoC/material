import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { history, replay } from '../editorial/history';
import { digest } from '../editorial/batch';
import type { Archive, Language } from '../../schemas/archive';
import { offset } from './operations';

export const periods = z.enum(['week', 'month', 'year', 'blit']);
export type Period = z.infer<typeof periods>;
type Window = { since: string; until: string };
type Entry = ReturnType<typeof history>[number];
export function bounds(period: Period, day: string): Window {
  const until = z.iso.date().parse(day);
  const since =
    period === 'week'
      ? offset(day, -6)
      : period === 'year'
        ? day.slice(0, 4) + '-01-01'
        : day.slice(0, 7) + '-01';
  return { since, until };
}

// Use the entire uncertainty interval for a year- or month-only start date.
export function classify(date: string | undefined, window: Window) {
  if (!date) return 'undated';
  const start = date.length === 4 ? date + '-01-01' : date.length === 7 ? date + '-01' : date;
  let end = date;
  if (date.length === 4) end = date + '-12-31';
  if (date.length === 7) {
    const next = new Date(start);
    next.setUTCMonth(next.getUTCMonth() + 1);
    end = offset(next.toISOString().slice(0, 10), -1);
  }
  if (end < window.since) return 'past';
  if (start > window.until) return 'future';
  return start < window.since || end > window.until ? 'uncertain' : 'in';
}

function index(data: Archive) {
  return new Map([...data.news, ...data.events].map((item) => [item.id, item]));
}

export function selectEntries(log: Entry[], revision: number, period: Period, until?: string) {
  const target = log.find((item) => item.sequence === revision);
  if (!target) throw Error('Unknown approved revision');
  const prefix = log.slice(0, revision);
  const selected = replay(prefix);
  const data = selected.data;
  if (revision !== log.length) {
    const active = replay(log).data;
    // Do not re-expose a retired or subsequently corrected record through an old report.
    for (const group of ['sources', 'events', 'news'] as const) {
      const current = new Map(active[group].map((item) => [item.id, digest(item)]));
      if (data[group].some((item) => current.get(item.id) !== digest(item)))
        throw Error(
          'Historical edition contains withdrawn or revised material; rebuild with current revision',
        );
    }
  }
  const range = bounds(period, until ?? target.createdAt.slice(0, 10));
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const events = data.events
    .filter((e) => classify(e.on, range) === 'in')
    .sort((a, b) => b.on.localeCompare(a.on));
  const articleDay = (id: string) => sources.get(id)?.published;
  const news = data.news
    .filter((n) => classify(articleDay(n.source), range) === 'in')
    .sort((a, b) => articleDay(b.source)!.localeCompare(articleDay(a.source)!));
  const dates = [...data.events.map((e) => e.on), ...data.news.map((n) => articleDay(n.source))];
  const changes: Array<{ id: string; revision: number; type: 'backfill' | 'correction' }> = [];
  const seen = new Map<string, string>();
  const current = index(data);
  for (const step of prefix) {
    if (step.action.kind !== 'publish') continue;
    for (const { snapshot } of step.action.batches) {
      for (const row of [...snapshot.data.news, ...snapshot.data.events]) {
        // The report date belongs to its source in this historical snapshot.
        const date =
          'on' in row ? row.on : snapshot.data.sources.find((ref) => ref.id === row.source)?.published;
        const hash = digest([row, date ?? null]);
        const active = current.get(row.id);
        const previous = seen.get(row.id);
        seen.set(row.id, hash);
        if (
          previous === hash ||
          classify(step.createdAt.slice(0, 10), range) !== 'in' ||
          !active ||
          digest([active, ('on' in active ? active.on : articleDay(active.source)) ?? null]) !== hash
        )
          continue;
        if (previous || classify(date, range) === 'past')
          changes.push({ id: row.id, revision: step.sequence, type: previous ? 'correction' : 'backfill' });
      }
    }
  }
  const counts = {
    events: events.length,
    news: news.length,
    backfills: changes.filter((c) => c.type === 'backfill').length,
    corrections: changes.filter((c) => c.type === 'correction').length,
    undated: dates.filter((d) => !d).length,
    uncertain: dates.filter((d) => classify(d, range) === 'uncertain').length,
  };
  return {
    revision,
    history: target.id,
    asOf: target.createdAt,
    period,
    range,
    counts,
    news,
    events,
    sources,
    current,
    changes,
  };
}
type Selection = ReturnType<typeof selectEntries>;
export function renderDigest(s: Selection, lang: Language) {
  const zh = lang === 'zh';
  const titles = {
    week: ['开源芯片周报', 'Open Silicon Weekly'],
    month: ['开源芯片月报', 'Open Silicon Monthly'],
    year: ['开源芯片年度回顾', 'Open Silicon Year in Review'],
    blit: ['Blit 选题草稿', 'Blit editorial brief'],
  };
  const c = s.counts;
  const lines = [
    '# ' + titles[s.period][zh ? 0 : 1],
    '',
    (zh ? '本地草稿，未发布' : 'Local draft, unpublished') +
      ' · ' +
      s.range.since +
      ' — ' +
      s.range.until +
      ' · v' +
      s.revision,
    '',
    (zh ? '内容快照时间 ' : 'Snapshot as of ') + s.asOf,
    '',
    s.history,
    '',
    zh
      ? '报道按原始发布日期，事件按起始日，补录与更正按版本日期。三类数量分列。'
      : 'Reports use publication dates, events use start dates, and edits use edition dates. Counts are separate.',
    '',
    zh
      ? '精度不足或未标日的记录不纳入本期流量。'
      : 'Dates with insufficient precision are excluded from period totals.',
    '',
    (zh
      ? [
          '事件 ' + c.events,
          '报道 ' + c.news,
          '补录 ' + c.backfills,
          '更正 ' + c.corrections,
          '全库未标日 ' + c.undated,
          '日期精度不足 ' + c.uncertain,
        ]
      : [
          'Events ' + c.events,
          'Reports ' + c.news,
          'Backfills ' + c.backfills,
          'Corrections ' + c.corrections,
          'Archive undated ' + c.undated,
          'Insufficient precision ' + c.uncertain,
        ]
    ).join(' · '),
    '',
  ];
  const related = (ids: string[]) =>
    ids
      .map((id) => {
        const ref = s.sources.get(id)!;
        return '[' + id + ' · ' + ref.grade + '](<' + ref.url + '>)';
      })
      .join(' · ');
  const describe = (id: string) => {
    const row = s.current.get(id)!;
    const date =
      'on' in row ? row.on + (row.end ? ' – ' + row.end : '') : s.sources.get(row.source)?.published;
    const evidence = 'on' in row ? row.sources : [row.source];
    const section = 'on' in row ? 'events' : 'news';
    const link = 'https://retrosoc.github.io/material/' + lang + '/' + section + '/' + row.id + '/';
    return [
      '### [' + row.title[lang] + '](' + link + ')',
      '',
      id + ' · ' + (date ?? (zh ? '日期待核' : 'Undated')),
      '',
      row.summary[lang],
      '',
      related(evidence),
      '',
    ];
  };
  if (s.period === 'blit') {
    const picks = [...s.events]
      .sort((a, b) => Number(!!b.milestone) - Number(!!a.milestone) || b.sources.length - a.sources.length)
      .slice(0, 5);
    for (const event of picks) {
      lines.push(...describe(event.id));
      lines.push(
        (zh ? '选题依据' : 'Selection') +
          ' · ' +
          (event.milestone
            ? zh
              ? '已标记的里程碑'
              : 'Reviewed milestone'
            : zh
              ? '近期事件'
              : 'Recent event') +
          ' · ' +
          event.entity +
          ' · ' +
          event.sources.length +
          (zh ? ' 个来源' : ' sources'),
        '',
      );
      lines.push(
        event.kind === 'plan' || event.kind === 'opening'
          ? zh
            ? '后续是否有提交、制造或回片的独立证据？'
            : 'Has a later submission, fabrication or delivery been documented?'
          : zh
            ? '哪些版本、测量条件或后续材料能检验这项进展？'
            : 'Which revisions, measurement conditions or follow-up sources could verify this progress?',
        '',
      );
    }
    if (!picks.length) lines.push(zh ? '本期无合适事件。' : 'No eligible events in this period.');
  } else {
    lines.push(zh ? '## 本期概览' : '## Overview', '');
    const milestones = s.events.filter((e) => e.milestone);
    const projects = new Set(s.events.flatMap((e) => [e.entity, ...(e.related ?? [])]));
    lines.push(
      zh
        ? '本期收录的事件涉及 ' +
            projects.size +
            ' 个实体，其中 ' +
            milestones.length +
            ' 项事件标记为里程碑。'
        : 'The selected events involve ' +
            projects.size +
            ' entities and include ' +
            milestones.length +
            ' milestones.',
      '',
    );
    const tags = ['architecture', 'processor', 'eda', 'pdk', 'fabrication', 'education', 'community'];
    const names = zh
      ? ['架构', '处理器', 'EDA', 'PDK', '流片与制造', '教育', '社区']
      : ['Architecture', 'Processors', 'EDA', 'PDK', 'Fabrication', 'Education', 'Community'];
    lines.push(
      zh ? '同一事件可能涉及多个主题。' : 'An event may appear in several topics.',
      '',
      ...tags.map(
        (key, i) => '- ' + names[i] + ' · ' + s.events.filter((e) => e.topics?.some((t) => t === key)).length,
      ),
      '',
    );
    if (milestones.length)
      lines.push(
        zh ? '## 里程碑选读' : '## Selected milestones',
        '',
        ...milestones
          .slice(0, 5)
          .map(
            (e) =>
              '- ' +
              e.on +
              ' · [' +
              e.title[lang] +
              '](https://retrosoc.github.io/material/' +
              lang +
              '/events/' +
              e.id +
              '/)',
          ),
        '',
      );
    lines.push(zh ? '## 报道' : '## Reports', '');
    for (const n of s.news) lines.push(...describe(n.id));
    lines.push(zh ? '## 事件' : '## Events', '');
    for (const e of s.events) lines.push(...describe(e.id));
    lines.push(zh ? '## 历史补录与更正' : '## Backfills and corrections', '');
    if (s.changes.length)
      lines.push(
        '<details><summary>' +
          (zh ? '展开变更明细' : 'Show change log') +
          ' · ' +
          s.changes.length +
          '</summary>',
        '',
      );
    for (const change of s.changes) {
      const row = s.current.get(change.id)!;
      const kind = zh ? (change.type === 'backfill' ? '补录' : '更正') : change.type;
      lines.push(
        '- v' +
          change.revision +
          ' · ' +
          kind +
          ' · ' +
          change.id +
          ' · ' +
          row.title[lang] +
          ' · ' +
          related('on' in row ? row.sources : [row.source]),
      );
    }
  }
  if (s.period !== 'blit' && s.changes.length) lines.push('', '</details>', '');
  return lines.join('\n') + '\n';
}

export function generateDigest(dir: string, period: Period, revision: number, until?: string, dry = false) {
  const selection = selectEntries(history('.'), revision, period, until);
  const { range, counts, history: head } = selection;
  const files = ['zh', 'en'].map((lang) => ({
    name: period + '-' + range.until + '-v' + revision + '-' + lang + '.md',
    content: renderDigest(selection, lang as Language),
  }));
  if (!dry) {
    const out = join(dir, 'digests');
    mkdirSync(out, { recursive: true });
    for (const file of files) {
      const temp = join(out, randomUUID() + '.tmp');
      writeFileSync(temp, file.content, { flag: 'wx', mode: 0o600 });
      renameSync(temp, join(out, file.name));
    }
  }
  return {
    revision,
    head,
    period,
    range,
    counts,
    dry,
    files: files.map((f) => ({ name: f.name, digest: digest(f.content) })),
  };
}
