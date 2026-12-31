import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { history, replay } from '../editorial/history';
import { digest, legacySnapshot, trilingualSnapshot } from '../editorial/batch';
import { type Archive, type Language } from '../../schemas/archive';
import { bilingualContent, trilingualContent, editionLanguages } from '../../site/src/lib/record-keys';
import { bounds, classify, type Period } from '../../site/src/lib/report-period';
export { periods, bounds, classify, type Period } from '../../site/src/lib/report-period';
type Entry = ReturnType<typeof history>[number];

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
  const seen = new Map<string, { hash: string; legacy: boolean; trilingual: boolean }>();
  const current = index(data);
  for (const step of prefix) {
    if (step.action.kind !== 'publish') continue;
    for (const { snapshot } of step.action.batches) {
      const legacy = legacySnapshot(snapshot);
      const trilingual = trilingualSnapshot(snapshot);
      for (const row of [...snapshot.data.news, ...snapshot.data.events]) {
        // The report date belongs to its source in this historical snapshot.
        const date =
          'on' in row ? row.on : snapshot.data.sources.find((ref) => ref.id === row.source)?.published;
        const hash = digest([row, date ?? null]);
        const active = current.get(row.id);
        const previous = seen.get(row.id);
        seen.set(row.id, { hash, legacy, trilingual });
        if (
          previous?.hash === hash ||
          // The first approved Taiwan translation is not a factual correction.
          (previous?.legacy && !legacy && previous.hash === digest(bilingualContent([row, date ?? null]))) ||
          (previous?.trilingual && !trilingual && previous.hash === digest(trilingualContent([row,date ?? null]))) ||
          classify(step.createdAt.slice(0, 10), range) !== 'in' ||
          !active
        )
          continue;
        const currentEntry = [active, ('on' in active ? active.on : articleDay(active.source)) ?? null];
        if (digest(legacy && !selected.legacy ? bilingualContent(currentEntry) : trilingual && !selected.trilingual ? trilingualContent(currentEntry) : currentEntry) !== hash) continue;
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
    legacy: selected.legacy,
    trilingual: selected.trilingual,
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
  if (lang === 'zh-tw' && s.legacy) throw Error('No reviewed Taiwan translation for this historical edition');
  if (lang === 'ja' && !editionLanguages(s).includes(lang)) throw Error('No reviewed Japanese translation for this historical edition');
  const choose = <T>(zh: T, tw: T, en: T, ja: T) => lang === 'zh' ? zh : lang === 'zh-tw' ? tw : lang === 'ja' ? ja : en;
  const titles = {
    day: choose('开源芯片单日回顾','開源晶片單日回顧','Open Silicon Daily','オープンシリコン日報'),
    week: choose('开源芯片周报', '開源晶片週報', 'Open Silicon Weekly', 'オープンシリコン週報'),
    month: choose('开源芯片月报', '開源晶片月報', 'Open Silicon Monthly', 'オープンシリコン月報'),
    year: choose('开源芯片年度回顾', '開源晶片年度回顧', 'Open Silicon Year in Review', 'オープンシリコン年次報告'),
    blit: choose('Blit 选题草稿', 'Blit 選題草稿', 'Blit editorial brief', 'Blit 編集企画案'),
  };
  const c = s.counts;
  const lines = [
    '# ' + titles[s.period],
    '',
    choose('本地草稿，未发布', '本機草稿，尚未發布', 'Local draft, unpublished', '未公開の下書き') +
      ' · ' +
      s.range.since +
      ' — ' +
      s.range.until +
      ' · v' +
      s.revision,
    '',
    choose('内容快照时间 ', '內容快照時間 ', 'Snapshot as of ', 'データ取得日時 ') + s.asOf,
    '',
    s.history,
    '',
    choose('报道按原始发布日期，事件按起始日，补录与更正按版本日期。三类数量分列。',
      '報導依原始發布日期、事件依起始日、補登與更正依版本日期分別統計。',
      'Reports use publication dates, events use start dates, and edits use edition dates. Counts are separate.', '報道は公開日、出来事は開始日、追記・訂正は版の公開日を基準に、個別に集計します。'),
    '',
    choose('精度不足或未标日的记录不纳入本期流量。',
      '日期精確度不足或未註明日期的紀錄不計入本期統計。',
      'Dates with insufficient precision are excluded from period totals.', '日付が不明なものや、対象期間内かどうか判断できない記録は集計から除外します。'),
    '',
    [
      choose('事件 ', '事件 ', 'Events ', '出来事 ') + c.events,
      choose('报道 ', '報導 ', 'Reports ', '報道 ') + c.news,
      choose('补录 ', '補登 ', 'Backfills ', '追記 ') + c.backfills,
      choose('更正 ', '更正 ', 'Corrections ', '訂正 ') + c.corrections,
      choose('全库未标日 ', '全庫未註明日期 ', 'Archive undated ', '全記録のうち日付不明 ') + c.undated,
      choose('日期精度不足 ', '日期精確度不足 ', 'Insufficient precision ', '日付の精度不足 ') + c.uncertain,
    ].join(' · '),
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
      id + ' · ' + (date ?? choose('日期待核', '日期待查證', 'Undated', '日付不明')),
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
        choose('选题依据', '選題依據', 'Selection', '選定理由') +
          ' · ' +
          (event.milestone
            ? choose('已标记的里程碑', '已標記的里程碑', 'Reviewed milestone', '主な出来事')
            : choose('近期事件', '近期事件', 'Recent event', '最近の出来事')) +
          ' · ' +
          event.entity +
          ' · ' +
          event.sources.length +
          choose(' 个来源', ' 筆來源', ' sources', ' 件の出典'),
        '',
      );
      lines.push(
        event.kind === 'plan' || event.kind === 'opening'
          ? choose('后续是否有提交、制造或回片的独立证据？', '後續是否有提交、製造或回片的獨立證據？',
              'Has a later submission, fabrication or delivery been documented?', 'その後の提出、製造、チップの受領を裏付ける独立した資料はありますか？')
          : choose('哪些版本、测量条件或后续材料能检验这项进展？', '哪些版本、量測條件或後續資料可驗證這項進展？',
              'Which revisions, measurement conditions or follow-up sources could verify this progress?', 'どの版、測定条件、続報を確認すれば進捗を検証できますか？'),
        '',
      );
    }
    if (!picks.length) lines.push(choose('本期无合适事件。', '本期沒有合適的事件。', 'No eligible events in this period.', 'この期間に該当する出来事はありません。'));
  } else {
    lines.push(choose('## 本期概览', '## 本期概覽', '## Overview', '## 概要'), '');
    const milestones = s.events.filter((e) => e.milestone);
    const projects = new Set(s.events.flatMap((e) => [e.entity, ...(e.related ?? [])]));
    lines.push(
      choose(
        '本期收录的事件涉及 ' + projects.size + ' 个实体，其中 ' + milestones.length + ' 项事件标记为里程碑。',
        '本期收錄的事件涵蓋 ' + projects.size + ' 個主體，其中 ' + milestones.length + ' 起事件列為里程碑。',
        'The selected events involve ' + projects.size + ' entities and include ' + milestones.length + ' milestones.',
        'この期間の出来事に関わる項目は ' + projects.size + ' 件で、主な出来事は ' + milestones.length + ' 件です。' ,
      ),
      '',
    );
    const tags = ['architecture', 'processor', 'eda', 'pdk', 'fabrication', 'education', 'community'];
    const names = choose(
      ['架构', '处理器', 'EDA', 'PDK', '流片与制造', '教育', '社区'],
      ['架構', '處理器', 'EDA', 'PDK', '投片與製造', '教育', '社群'],
      ['Architecture', 'Processors', 'EDA', 'PDK', 'Fabrication', 'Education', 'Community'],
      ['アーキテクチャ','プロセッサ','EDA','PDK','テープアウトと製造','教育','コミュニティ'],
    );
    lines.push(
      choose('同一事件可能涉及多个主题。', '同一事件可能涉及多個主題。', 'An event may appear in several topics.', '同じ出来事が複数の分野に含まれる場合があります。'),
      '',
      ...tags.map(
        (key, i) => '- ' + names[i] + ' · ' + s.events.filter((e) => e.topics?.some((t) => t === key)).length,
      ),
      '',
    );
    if (milestones.length)
      lines.push(
        choose('## 里程碑选读', '## 里程碑選讀', '## Selected milestones', '## 主な出来事'),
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
    lines.push(choose('## 报道', '## 報導', '## Reports', '## 報道'), '');
    for (const n of s.news) lines.push(...describe(n.id));
    lines.push(choose('## 事件', '## 事件', '## Events', '## 出来事'), '');
    for (const e of s.events) lines.push(...describe(e.id));
    lines.push(choose('## 历史补录与更正', '## 歷史紀錄補登與更正', '## Backfills and corrections', '## 過去の記録の追記と訂正'), '');
    if (s.changes.length)
      lines.push(
        '<details><summary>' +
          choose('展开变更明细', '展開變更明細', 'Show change log', '変更履歴を表示') +
          ' · ' +
          s.changes.length +
          '</summary>',
        '',
      );
    for (const change of s.changes) {
      const row = s.current.get(change.id)!;
      const kind = change.type === 'backfill' ? choose('补录', '補登', 'backfill', '追記') : choose('更正', '更正', 'correction', '訂正');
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
  const available = editionLanguages(selection);
  const files = available.map((lang) => ({
    name: period + '-' + range.until + '-v' + revision + '-' + lang + '.md',
    content: renderDigest(selection, lang),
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
