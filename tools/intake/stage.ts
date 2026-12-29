import { join } from 'node:path';
import { renameSync, writeFileSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { stringify, parse } from 'yaml';
import { catalog, keyOf, type Key } from '../dataset/contract';
import type { Milestone } from '../../schemas/archive';
import { validateArchive } from '../archive';
import { digest, hash, read, slug } from '../editorial/batch';
import { articleUrl } from './http';
import { sourceKey } from '../migration/parse';
import { checkedOrder, editorialContext } from './work-order';
import { extract, releaseTag } from './facts';
import { renderProofs } from './proofs';

const text = z.string().trim().min(1).max(1200);
const copy = z.strictObject({ zh: text, 'zh-tw': text, en: text, ja: text });
const common = z.strictObject({
  facts: hash,
  proofs: hash,
  author: text,
  consultDate: z.iso.date(),
  grade: z.literal('S'),
  sourceName: copy,
  subject: slug,
  originalChecked: z.literal(true),
  safeForPublicReview: z.literal(true),
  resolution: text,
});
const decision = z.union([
  common.extend({ eventTitle: copy, eventSummary: copy, kind: z.literal('release') }),
  common.extend({ existingEvent: slug }),
]);
export type Files = Record<string, string>;
export type Context = ReturnType<typeof editorialContext>;

function closure(context: Context, start: Key) {
  const records = catalog(context.edition);
  const keys = new Set<Key>([start]);
  for (const key of keys) {
    const item = records.get(key);
    if (!item) throw Error('Missing referenced record ' + key);
    for (const ref of item.references) keys.add(ref);
  }
  return [...keys].map((key) => key.split('/')[1]);
}

export function proposal(dir: string, batch: string, context: Context) {
  const order = checkedOrder(dir, batch, context);
  const proofs = parse(read(join(dir, batch + '.yaml')));
  renderProofs(proofs, { revision: context.baseline[0], groups: context.groups });
  const approval = decision.parse(parse(read(join(dir, batch + '.proposal.yaml'))));
  if (approval.facts !== digest(order) || approval.proofs !== digest(proofs))
    throw Error('Changed private work order');
  const [facts] = order.records;
  const [draft] = proofs.drafts;
  const g = context.groups.find((item) => item.id === facts.group)!;
  if (
    order.records.length !== 1 ||
    proofs.drafts.length !== 1 ||
    facts.group !== draft.group ||
    g.entries.length !== 1 ||
    g.status !== 'pending' ||
    !['unmatched', 'possible-event'].includes(g.route)
  )
    throw Error('Requires separate editorial reconciliation');
  const entry = g.entries[0];
  const feed = context.feeds.find((f) => f.id === entry.feed);
  if (
    !feed?.enabled ||
    !feed.entity ||
    articleUrl(feed, entry.url) !== entry.url ||
    entry.lead ||
    entry.upstreamVersion ||
    !entry.published ||
    approval.consultDate < entry.published ||
    approval.consultDate > new Date().toISOString().slice(0, 10)
  )
    throw Error('Unverified feed, original or date');
  const { edition } = context;
  if (edition.bases.has(batch)) throw Error('Batch already used');
  const key = sourceKey(entry.url);
  // Also check superseded and withdrawn evidence, regardless of the current URL.
  if (
    context.prior.some(
      ({ action }) =>
        action.kind === 'publish' &&
        action.batches.some(({ snapshot }) => snapshot.data.sources.some((s) => sourceKey(s.url) === key)),
    )
  )
    throw Error('Previous evidence must be reviewed separately');
  if (
    facts.entities.length !== 1 ||
    facts.entities[0] !== approval.subject ||
    facts.proposed.length ||
    !facts.topics.length ||
    facts.flags.length ||
    !facts.claims.length ||
    facts.claims.some((c) => c.confidence !== 'supported' || c.negated || c.end || c.place || c.quantity)
  )
    throw Error('Unresolved subject, classification or claim');

  const source = {
    id: batch + '-source',
    url: entry.url,
    name: approval.sourceName,
    grade: approval.grade,
    verification: 'checked' as const,
    author: approval.author,
    published: entry.published,
    consulted: approval.consultDate,
  };
  const raw = extract(g);
  const linked = 'existingEvent' in approval;
  let event: Milestone;
  if ('existingEvent' in approval) {
    const target = edition.data.events.find((e) => e.id === approval.existingEvent);
    if (
      !target ||
      target.entity !== approval.subject ||
      feed.adapter !== 'ecos' ||
      feed.id !== 'ecos-cn' ||
      feed.entity !== 'ecos' ||
      entry.language !== 'zh' ||
      entry.prerelease !== undefined ||
      entry.nativeId !== key ||
      g.decision?.outcome !== 'link-event' ||
      g.decision.event !== target.id ||
      ![target.entity, ...(target.related ?? [])].includes(feed.entity) ||
      !g.entities.includes(target.entity) ||
      !facts.topics.some((t) => target.topics?.includes(t)) ||
      target.kind !== 'release' ||
      target.on > entry.published ||
      raw.flags.some((f) => !['resolve-entity', 'possible-event', 'classify'].includes(f)) ||
      facts.claims.some((c) => c.kind !== 'context' || c.on !== target.on || c.locator === 'title')
    )
      throw Error('Existing release requires explicit evidence, event and date reconciliation');
    event = target;
  } else {
    const release = releaseTag(entry);
    if (
      feed.adapter !== 'github' ||
      !release ||
      entry.prerelease !== false ||
      !/^[1-9]\d*$/.test(entry.nativeId) ||
      feed.entity !== approval.subject ||
      release.entity !== approval.subject ||
      g.route !== 'unmatched' ||
      ((g.decision || feed.id !== 'yosys-releases') && g.decision?.outcome !== 'new-event') ||
      raw.flags.length ||
      !facts.claims.some(
        (c) =>
          c.locator === raw.claims[0]?.locator &&
          c.statement === raw.claims[0]?.statement &&
          c.locator.includes('published_at'),
      ) ||
      facts.claims.some((c) => c.on !== entry.published || c.kind !== 'announcement')
    )
      throw Error('Unresolved official release or classification');
    event = {
      id: batch + '-release',
      on: entry.published,
      kind: approval.kind,
      topics: facts.topics,
      entity: approval.subject,
      sources: [source.id],
      title: approval.eventTitle,
      summary: approval.eventSummary,
    };
  }
  const news = {
    id: batch + '-news',
    source: source.id,
    events: [event.id],
    title: draft.title,
    summary: draft.summary,
  };
  const dependencies = closure(context, linked ? keyOf('events', event.id) : keyOf('entities', event.entity));
  const entity = edition.data.entities.find((row) => row.id === event.entity)!;
  const selection = {
    name: batch,
    records: linked
      ? [...dependencies, source.id, news.id]
      : [...entity.sources, source.id, event.entity, event.id, news.id],
  };
  // A proposal may be compared to an immutable pre-migration baseline.
  // Project new records only while checking references against a historical
  // archive. The draft, the decision and the proposed files stay four-language.
  const baselineText = (text: z.infer<typeof copy>) => {
    const { zh, 'zh-tw': tw, en } = text;
    return edition.legacy ? { zh, en } : edition.trilingual ? { zh, 'zh-tw': tw, en } : text;
  };
  validateArchive({
    ...edition.data,
    sources: [...edition.data.sources, { ...source, name: baselineText(source.name) }],
    events: linked ? edition.data.events : [...edition.data.events,
      { ...event, title: baselineText(event.title), summary: baselineText(event.summary) }],
    news: [...edition.data.news,
      { ...news, title: baselineText(news.title), summary: baselineText(news.summary) }],
  }, edition.legacy, edition.trilingual);
  const related = [...edition.active]
    .filter(
      ([, { snapshot }]) =>
        snapshot.data.entities.some((e) => dependencies.includes(e.id)) ||
        snapshot.data.sources.some((s) => dependencies.includes(s.id)),
    )
    .map(([name]) => name);
  const records: Record<string, object> = {
    'data/sources.yaml': source,
    ...(!linked && { 'data/events.yaml': event }),
    'data/news.yaml': news,
    'editorial/batches.yaml': selection,
  };
  return {
    records,
    source,
    event,
    news,
    selection,
    related,
    baseline: context.baseline[1],
    localOnly: feed.id !== 'yosys-releases',
    linked,
  };
}
export type Plan = ReturnType<typeof proposal>;

export function proposedFiles(plan: Plan, base: (path: string) => string = read): Files {
  const files: Files = {};
  for (const [path, item] of Object.entries(plan.records)) {
    const text = base(path).replaceAll('\r', '');
    const rows = parse(text);
    if (
      rows.some((r: { name: string; id: string }) =>
        path === 'editorial/batches.yaml'
          ? r.name === plan.selection.name
          : r.id === (item as { id: string }).id,
      )
    )
      throw Error('Draft already present: ' + path);
    files[path] = text.trimEnd() + '\n\n' + stringify([item], { lineWidth: 0 });
  }
  return files;
}

export function applyProposal(plan: Plan) {
  if (plan.localOnly) throw Error('Local pilot only');
  const originals = new Map<string, Buffer>();
  const files = proposedFiles(plan, (path) => {
    const bytes = readFileSync(path);
    originals.set(path, bytes);
    return bytes.toString('utf8');
  });
  const written: string[] = [];
  const replace = (path: string, text: string | Buffer) => {
    const tmp = path + '.' + randomUUID() + '.tmp';
    writeFileSync(tmp, text, { flag: 'wx' });
    renameSync(tmp, path);
  };
  try {
    for (const [path, content] of Object.entries(files)) {
      if (!readFileSync(path).equals(originals.get(path)!)) throw Error('Concurrent edit: ' + path);
      replace(path, content);
      written.push(path);
    }
  } catch (error) {
    for (const path of written.reverse())
      if (readFileSync(path, 'utf8') === files[path]) replace(path, originals.get(path)!);
    throw error;
  }
}
