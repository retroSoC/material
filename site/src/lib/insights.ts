import { createHash } from 'node:crypto';
import { parse } from 'yaml';
import { z } from 'zod';
import type { Archive } from '../../../schemas/archive';
import { bounds, classify } from './report-period';

const slug = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const phrase = z.string().trim().min(1);
const pair = z.strictObject({ zh: phrase, 'zh-tw': phrase, en: phrase, ja: phrase });
const unique = (values: string[]) => new Set(values).size === values.length;
const item = z.strictObject({
  event: slug,
  news: slug.optional(),
  run: slug.optional(),
  sources: z.array(slug).min(1).refine(unique),
  heading: pair,
  body: pair,
});
const issue = z
  .strictObject({
    id: slug,
    period: z.enum(['day', 'week', 'month', 'year']),
    // A source-date edition can feature a current account of an older event.
    // All selected reports must be dated within this issue's window.
    selection: pair.optional(),
    // The signed edition that introduced or last edited this feed item.
    feedRevision: z.int().min(116).optional(),
    until: z.iso.date(),
    title: pair,
    intro: pair,
    sections: z.array(item).min(1).max(12),
    pin: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .refine(v=>v.period==='day'?!!v.selection:v.period!=='year'||!v.selection,
    'Publication selections support day, week and month only. Daily issues require selection criteria.')
  .refine((v) => unique(v.sections.map((s) => s.event)), 'Duplicate event');
export type Issue = z.infer<typeof issue>;

export function parseIssues(text: string) {
  return z
    .array(issue)
    .refine((rows) => unique(rows.map((r) => r.id)), 'Duplicate issue')
    .parse(parse(text));
}

// Bind the prose to the exact records and sources an editor consulted.
// No archive-global timestamp enters this hash. An unrelated addition is safe.
export function evidencePin(data: Archive, article: Issue) {
  const range = bounds(article.period, article.until);
  let inPeriod = 0;
  const evidence = [];
  for (const section of article.sections) {
    const event = data.events.find((e) => e.id === section.event);
    const news = data.news.find((n) => n.id === section.news);
    const run = data.tapeouts.find((r) => r.id === section.run);
    if (
      !event ||
      (section.news && !news?.events.includes(event.id)) ||
      (section.run && (!run || run.id !== event.shuttle))
    )
      return null;
    const state = classify(event.on, range);
    if (state !== 'in' && state !== 'past') return null;
    if (article.selection) {
      const publication=data.sources.find(s=>s.id===news?.source)?.published;
      if(!news || classify(publication,range)!=='in')return null;
      inPeriod++;
    } else if (state === 'in') inPeriod++;
    const allowed = new Set([...event.sources, ...(run?.sources ?? []), ...(news ? [news.source] : [])]);
    if (section.sources.some((id) => !allowed.has(id)) || (news && !section.sources.includes(news.source)))
      return null;
    const refs = [...allowed].sort().map((id) => data.sources.find((s) => s.id === id));
    if (refs.some((s) => !s || s.verification !== 'checked')) return null;
    if (
      refs.some(
        (s) =>
          s &&
          section.sources.includes(s.id) &&
          s.published &&
          ['future', 'uncertain'].includes(classify(s.published, range)),
      )
    )
      return null;
    evidence.push({ event, news, run, refs });
  }
  if (!inPeriod || (article.period==='day' && !article.selection)) return null;
  if(article.selection)evidence.push({period:article.period,until:article.until});
  return createHash('sha256')
    .update(
      JSON.stringify(evidence, (_, v) =>
        v && typeof v === 'object' && !Array.isArray(v)
          ? Object.fromEntries(
              Object.keys(v)
                .sort()
                .map((k) => [k, v[k]]),
            )
          : v,
      ),
    )
    .digest('hex');
}

export function approvedIssues(data: Archive, text: string) {
  return parseIssues(text).filter((row) => evidencePin(data, row) === row.pin);
}

export function insightPaths(issues: Issue[]) {
  return issues.length ? ['insights/', ...issues.map((i) => 'insights/' + i.id + '/')] : [];
}

// Counts are for the whole signed archive in this window, not the selected examples.
export function stats(data: Archive, article: Issue) {
  const range = bounds(article.period, article.until);
  const dates = new Map(data.sources.map((s) => [s.id, s.published]));
  const events = data.events.map((e) => classify(e.on, range));
  const news = data.news.map((n) => classify(dates.get(n.source), range));
  const all = [...events, ...news];
  return {
    range,
    selected:new Set(article.sections.flatMap(section=>section.news?[section.news]:[])).size,
    events: events.filter((d) => d === 'in').length,
    news: news.filter((d) => d === 'in').length,
    undated: all.filter((d) => d === 'undated').length,
    uncertain: all.filter((d) => d === 'uncertain').length,
  };
}
