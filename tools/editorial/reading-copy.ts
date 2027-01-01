import { languages, type Language } from '../../schemas/archive';
import { detailFacts, groups, legacySnapshot, trilingualSnapshot, localizedFields, revisions, type PublishedSnapshot } from './batch';
import { type reviewForm } from './history';

function plain(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;')
    .replaceAll('\n', '<br>')
    .replaceAll('[', '&#91;')
    .replaceAll(']', '&#93;');
}

function numbers(s: string) {
  return (s.match(/\d+(?:[.,]\d+)*(?:%|nm|GHz|MHz)?/gi) ?? []).sort().join(' ');
}

// Human-readable aid. The matching YAML, not this view, is the input to decide.
export function readingCopy(snapshot: PublishedSnapshot, form: Pick<ReturnType<typeof reviewForm>, 'base' | 'versions'>, previous?: PublishedSnapshot) {
  const legacy = legacySnapshot(snapshot);
  const three = trilingualSnapshot(snapshot);
  const columns = legacy ? ['zh', 'en'] as const : three ? ['zh', 'zh-tw', 'en'] as const : languages;
  const prior = previous ? revisions(previous) : null;
  const keys = Object.keys(form.versions) as (keyof typeof form.versions)[];
  const changed = prior ? keys.filter((k) => form.versions[k] !== prior[k]).join('、') : '首次提交';
  const rows = [
    '# ' + snapshot.name + (legacy ? ' · 历史双语校样' : three ? ' · 历史三语校样' : ' · 简中、台湾繁中、英文与日文对照校样'),
    '',
    '当前批次基于版本 ' + form.base + '，本次变化为 ' + (changed || '无') + '。校样只供核对。',
    '',
    '请查阅来源，复核数字、单位、日期精度、术语、否定和不确定表述。逐条检查各语言的正文、界面、图注和替代文本。数字提示只比较写法，不能判断含义。',
    ...(legacy || three ? [] : ['日文须核对日本行业用语、常体与敬体、応募、設計データの提出、試作チップの受領、実測。']),
    ...(legacy ? [] : ['台湾繁中请对照简中原文与英文参考，核对在地惯用语、专名、投稿与投片阶段。']),
    '',
    '由编辑填写[审核单](' +
      snapshot.name +
      '.review.yaml)的 review 部分。决定和公开理由会进入版本管理，请勿填写私密备注。',
    '',
    '## 证据',
    '',
  ];
  for (const source of snapshot.data.sources) {
    rows.push(
      '- ' +
        source.id +
        ' · ' +
        source.grade +
        ' · ' +
        plain(source.author) +
        ' · [原始资料](<' +
        source.url +
        '>)' +
        (source.authorUrl ? ' · [作者身份](<' + source.authorUrl + '>)' : ''),
    );
  }
  for (const group of groups)
    for (const row of snapshot.data[group]) {
      rows.push('', '## ' + row.id, '');
      const facts: Record<string, unknown> = { ...row };
      const copy: [string, Partial<Record<Language, string>>][] = [];
      if ('details' in row && row.details)
        facts.details = detailFacts(row.details, (key, value) => copy.push([key, value]));
      for (const field of localizedFields[group]) {
        copy.push([field, facts[field] as Record<Language, string>]);
        delete facts[field];
      }
      if ('projectReview' in row && row.projectReview) {
        const {scope,locator,...evidence}=row.projectReview;
        copy.push(['projectReview.scope',scope],['projectReview.locator',locator]);
        facts.projectReview=evidence;
      }
      if ('coverage' in row && row.coverage) {
        facts.coverage=row.coverage.map(({claim,limit,...edge})=>{
          copy.push(['coverage.'+edge.event+'.claim',claim],['coverage.'+edge.event+'.limit',limit]);
          return edge;
        });
      }
      if ('designLinks' in row && row.designLinks) {
        facts.designLinks=row.designLinks.map(({name,note,...entry})=>{
          copy.push(['design.'+entry.id+'.name',name],['design.'+entry.id+'.note',note]);
          return entry;
        });
      }
      if ('placeReview' in row && row.placeReview) {
        const {note,...rest}=row.placeReview;
        copy.push(['placeReview.note',note]);
        facts.placeReview=rest;
      }
      if ('contributions' in row && row.contributions) {
        facts.contributions = row.contributions.map(({ role, ...entry }) => {
          copy.push(['role.' + entry.actor, role]);
          return entry;
        });
      }
      if ('progress' in row && row.progress) {
        facts.progress = row.progress.map(({ note, ...item }) => {
          copy.push(['progress.' + item.stage, note]);
          return item;
        });
      }
      if (snapshot.wiki[row.id]) copy.push(['body', snapshot.wiki[row.id]]);
      rows.push('```json', JSON.stringify(facts, null, 2), '```', '');
      if (copy.length) rows.push(
        legacy ? '| 字段 | 中文 | English |' : three ? '| 字段 | 简体中文 | 繁體中文（臺灣） | English |' : '| 字段 | 简体中文 | 繁體中文（臺灣） | English | 日本語 |',
        legacy ? '| --- | --- | --- |' : three ? '| --- | --- | --- | --- |' : '| --- | --- | --- | --- | --- |',
      );
      for (const [field, pair] of copy) {
        const values = columns.map(lang => {
          if (!pair[lang]) throw Error('Missing ' + lang + ' for ' + row.id + '/' + field);
          return pair[lang];
        });
        const flag = new Set(values.map(numbers)).size > 1 ? ' · 复核数字' : '';
        rows.push('| ' + field + flag + ' | ' + values.map(plain).join(' | ') + ' |');
      }
    }
  return rows.join('\n') + '\n';
}
