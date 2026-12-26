import { join } from 'node:path';
import { renameSync, writeFileSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { stringify, parse } from 'yaml';
import { archiveSchema } from '../../schemas/archive';
import { validateArchive } from '../archive';
import { digest, hash, read, slug } from '../editorial/batch';
import { articleUrl } from './http';
import { sourceKey } from '../migration/parse';
import { checkedOrder, editorialContext } from './work-order';
import { extract } from './facts';
import { renderProofs } from './proofs';

const text = z.string().trim().min(1).max(1200);
const copy = z.strictObject({ zh: text, en: text });
const decision = z.strictObject({
  facts: hash,
  proofs: hash,
  author: text,
  consultDate: z.iso.date(),
  grade: z.enum(['S', 'A', 'B', 'C']),
  sourceName: copy,
  subject: slug,
  eventTitle: copy,
  eventSummary: copy,
  kind: archiveSchema.shape.events.element.shape.kind,
  originalChecked: z.literal(true),
  safeForPublicReview: z.literal(true),
  resolution: text,
});

export type Files = Record<string, string>;
export type Context = ReturnType<typeof editorialContext>;
function historyForSource(context: Context) {
  return context.prior.flatMap((item) =>
    item.action.kind === 'publish' ? item.action.batches.flatMap((b) => b.snapshot.data.sources) : [],
  );
}

// The initial promotion path deliberately handles one new primary story,
// with an existing subject and one event. More complex work stays in review.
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
    g.route !== 'unmatched' ||
    g.entries[0].prerelease !== false ||
    !/^[1-9]\d*$/.test(g.entries[0].nativeId) ||
    !/^https:\/\/github\.com\/YosysHQ\/yosys\/releases\/tag\/v\d+(?:\.\d+)+$/.test(g.entries[0].url)
  )
    throw Error('Requires separate editorial reconciliation');
  const entry = g.entries[0];
  const feed = context.feeds.find((f) => f.id === entry.feed);
  if (
    !feed ||
    feed.adapter !== 'github' ||
    feed.entity !== approval.subject ||
    articleUrl(feed, entry.url) !== entry.url ||
    approval.grade !== 'S'
  )
    throw Error('Only official releases for the configured entity are supported');
  if (context.edition.withdrawals.size) {
    const key = sourceKey(entry.url);
    for (const item of historyForSource(context)) {
      if (sourceKey(item.url) === key) throw Error('Previous evidence must be reviewed separately');
    }
  }
  if (
    facts.entities.length !== 1 ||
    facts.entities[0] !== approval.subject ||
    facts.proposed.length ||
    !facts.topics.length ||
    facts.flags.length ||
    !facts.claims.length ||
    extract(g).flags.length ||
    !facts.claims.some(
      (c) =>
        c.locator === extract(g).claims[0]?.locator &&
        c.statement === extract(g).claims[0]?.statement &&
        c.locator.includes('published_at'),
    ) ||
    facts.claims.some((c) => c.confidence !== 'supported' || c.negated || c.kind !== 'announcement')
  )
    throw Error('Unresolved subject, classification or claim');
  if (
    !entry.published ||
    approval.kind !== 'release' ||
    approval.consultDate < entry.published ||
    approval.consultDate > new Date().toISOString().slice(0, 10) ||
    facts.claims.some((c) => c.on !== entry.published || c.end)
  )
    throw Error('Only a dated release can enter this path');
  const { edition } = context;
  const entity = edition.data.entities.find((e) => e.id === approval.subject)!;
  if (edition.data.sources.some((s) => sourceKey(s.url) === sourceKey(entry.url)))
    throw Error('Existing source');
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
  const event = {
    id: batch + '-release',
    on: entry.published,
    kind: approval.kind,
    topics: facts.topics,
    entity: entity.id,
    sources: [source.id],
    title: approval.eventTitle,
    summary: approval.eventSummary,
  };
  const news = {
    id: batch + '-news',
    source: source.id,
    events: [event.id],
    title: draft.title,
    summary: draft.summary,
  };
  const selection = { name: batch, records: [...entity.sources, source.id, entity.id, event.id, news.id] };
  if (edition.bases.has(batch)) throw Error('Batch already used');
  const next = {
    ...edition.data,
    sources: [...edition.data.sources, source],
    events: [...edition.data.events, event],
    news: [...edition.data.news, news],
  };
  validateArchive(next);
  const related = [...edition.active]
    .filter(([, a]) => a.snapshot.data.entities.some((e) => e.id === entity.id))
    .map(([name]) => name);
  const records: Record<string, object> = {
    'data/sources.yaml': source,
    'data/events.yaml': event,
    'data/news.yaml': news,
    'editorial/batches.yaml': selection,
  };
  return { records, source, event, news, selection, related, baseline: context.baseline[1] };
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
