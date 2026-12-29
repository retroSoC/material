import type { Archive } from '../../schemas/archive';
import type { Candidate, Feed, Observation } from '../../schemas/intake';
import { digest, sourceKey } from '../migration/parse';
import { digest as contentDigest, read } from '../editorial/batch';
import { history, replay, type Entry } from '../editorial/history';
import { registry } from './registry';
import { parse } from 'yaml';
import type { State } from './state';

// A URL from a superseded or withdrawn batch must never look like a new lead.
export function retiredSources(prior: Entry[], archive: Archive) {
  const keys = new Set<string>();
  for (const { action } of prior)
    if (action.kind === 'publish')
      for (const { snapshot } of action.batches)
        for (const source of snapshot.data.sources) keys.add(sourceKey(source.url));
  for (const source of archive.sources) keys.delete(sourceKey(source.url));
  return keys;
}

export function referenceData() {
  const prior = history('.');
  const edition = replay(prior);
  const feeds = registry(
    parse(read('editorial/feeds.yaml')),
    edition.data.entities.map((e) => e.id),
  );
  const library = new Map<string, string[]>();
  for (const line of read('data/library/sources.jsonl').trim().split('\n')) {
    const entry = JSON.parse(line) as { key: string; records: string[] };
    library.set(entry.key, entry.records);
  }
  return {
    revision: edition.last!.sequence,
    archive: edition.data,
    feeds,
    library,
    retired: retiredSources(prior, edition.data),
  };
}

const fold = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const words = (s: string) => new Set(fold(s).match(/[a-z][a-z0-9]{3,}/g) ?? []);
const unique = (values: string[]) => [...new Set(values)].sort();

function groupKey(item: Observation) {
  const link = new URL(item.url);
  // The same issue number alone is not enough to join two stories.
  if (item.feed === 'xiangshan-blog' && link.hostname === 'docs.xiangshan.cc') {
    const issue = link.pathname.match(/\/(\d{4})\/(\d{2})\/(\d{2})\/biweekly-(\d+)(-en)?\/$/);
    const number = item.title.match(/(?:XiangShan Biweekly|香山双周报)\s*(\d+)\b/i)?.[1];
    if (
      issue &&
      issue[4] === number &&
      issue.slice(1, 4).join('-') === item.published &&
      item.language === (issue[5] ? 'en' : 'zh')
    )
      return 'xiangshan:' + item.published + ':' + number;
  }
  return 'url:' + sourceKey(item.url);
}

function explicitlyNamed(title: string, name: string) {
  const key = fold(name);
  if (key.length < 3 && !/[\u3400-\u9fff]/.test(key)) return false;
  if (key.length < 2) return false;
  if (/^[a-z0-9-]+$/.test(key))
    return fold(title)
      .split(/[^a-z0-9-]+/)
      .includes(key);
  return fold(title).includes(key);
}

function possibleEvents(items: Observation[], entityIds: string[], archive: Archive) {
  const headline = items.map((o) => o.title).join(' ');
  const context = [headline, ...items.map((o) => new URL(o.url).pathname.split('/').join(' '))].join(' ');
  const shuttles = archive.tapeouts.filter((t) => explicitlyNamed(context, t.name)).map((t) => t.id);
  const names = words(headline);
  // Shared vocabulary and a nearby announcement are clues for editors only.
  return archive.events.flatMap((event) => {
    if (event.shuttle && shuttles.includes(event.shuttle))
      return [{ event: event.id, reason: 'shuttle ' + event.shuttle + '; check stage and dates' }];
    if (shuttles.length) return [];
    if (!entityIds.some((id) => id === event.entity || event.related?.includes(id))) return [];
    if (!items.some((item) => item.published && item.published.slice(0, 4) === event.on.slice(0, 4)))
      return [];
    const terms = words([event.title.en, event.summary.en].join(' '));
    const common = [...names].filter(
      (t) =>
        terms.has(t) &&
        ![
          'tiny',
          'tapeout',
          'chip',
          'chips',
          'design',
          'designs',
          'designing',
          'make',
          'open',
          'source',
          'with',
          'from',
          'your',
          'more',
          'that',
          'workshop',
          'workshops',
          'silicon',
          'news',
          'into',
          'project',
          'about',
          'they',
          'will',
          'this',
          'their',
          'first',
          'community',
          'hardware',
          'openly',
          'risc',
        ].includes(t),
    );
    return common.length >= 2
      ? [{ event: event.id, reason: 'entity and year, terms: ' + common.join(', ') }]
      : [];
  });
}

// Bind a linkage to the event and the evidence actually relied on. An
// unrelated UI release need not invalidate editorial routing.
export function targetHash(archive: Archive, id?: string) {
  const event = archive.events.find((e) => e.id === id);
  if (!event) return undefined;
  const sources = event.sources.map((ref) => archive.sources.find((s) => s.id === ref));
  return sources.every(Boolean) ? contentDigest({ event, sources }) : undefined;
}

export function groupCandidates(
  records: State['candidates'],
  archive: Archive,
  feeds: Feed[],
  library: Map<string, string[]>,
  decisions: State['decisions'] = [],
  retired: ReadonlySet<string> = new Set(),
) {
  const grouped = new Map<string, Candidate[]>();
  const citations = new Map<string, string[]>();
  for (const source of archive.sources) {
    const key = sourceKey(source.url);
    citations.set(key, [...(citations.get(key) ?? []), source.id]);
  }
  for (const record of Object.values(records)) {
    const key = groupKey(record.revisions.at(-1)!);
    grouped.set(key, [...(grouped.get(key) ?? []), record]);
  }
  return [...grouped]
    .map(([key, members]) => {
      members.sort((a, b) => a.id.localeCompare(b.id));
      const entries = members.map((m) => m.revisions.at(-1)!);
      const urls = unique(entries.map((item) => sourceKey(item.url)));
      const sources = unique(urls.flatMap((url) => citations.get(url) ?? []));
      const intakeRows = unique(urls.flatMap((url) => library.get(url) ?? []));
      const news = archive.news.filter((n) => sources.includes(n.source));
      const events = unique([
        ...news.flatMap((n) => n.events),
        ...archive.events.filter((e) => e.sources.some((s) => sources.includes(s))).map((e) => e.id),
      ]);
      const publisherHints = unique(
        feeds
          .filter((f) => entries.some((e) => e.feed === f.id))
          .flatMap((f) => (f.entity ? [f.entity] : [])),
      );
      // A publisher label can also be a historical alias for one particular run.
      const publishers = feeds.filter((f) => entries.some((e) => e.feed === f.id)).map((f) => fold(f.name));
      const names = archive.entities
        .filter((e) =>
          entries.some((r) =>
            [e.name.en, e.name.zh, ...(e.name['zh-tw'] ? [e.name['zh-tw']] : []), ...(e.name.ja ? [e.name.ja] : []), ...e.aliases].some(
              (name) => !publishers.includes(fold(name)) && explicitlyNamed(r.title, name),
            ),
          ),
        )
        .map((e) => e.id);
      const entities = unique([...publisherHints, ...names]);
      const similar = possibleEvents(entries, entities, archive).filter((e) => !events.includes(e.event));
      const revised = members.some((m) => m.revisions.length > 1);
      const id = digest(key);
      const inactive = urls.some((url) => retired.has(url));
      const fingerprint = digest(
        JSON.stringify(members.map((m) => [m.id, m.status, m.revisions.length, m.revisions.at(-1)])),
      );
      const version = inactive ? digest('retired:' + fingerprint) : fingerprint;
      const last = decisions.findLast((d) => d.group === id && d.version === version);
      const staleLink =
        last?.outcome === 'link-event' &&
        (!last.targetHash || last.targetHash !== targetHash(archive, last.event));
      const decision = staleLink ? undefined : last;
      const status =
        decision?.outcome === 'reject'
          ? 'rejected'
          : decision?.outcome === 'need-evidence'
            ? 'disputed'
            : members.every((m) => m.status === 'rejected')
              ? 'rejected'
              : members.some((m) => m.status !== 'pending')
                ? 'disputed'
                : 'pending';
      const route = inactive
        ? 'retired-source'
        : revised
          ? 'revision'
          : sources.length
            ? 'known-source'
            : intakeRows.length
              ? 'historical-source'
              : similar.length
                ? 'possible-event'
                : 'unmatched';
      const reasons = [
        key.startsWith('xiangshan:')
          ? 'Publisher, issue, permalink and publication day agree'
          : 'Canonical article URL',
        ...(staleLink ? ['Linked event or its evidence changed; review the link again'] : []),
        ...(inactive ? ['Withdrawn or replaced evidence; require editorial reconciliation'] : []),
        ...(revised ? ['Original content changed; compare revisions'] : []),
        ...(sources.length ? ['Published citation matched; inspect for corrections'] : []),
        ...(intakeRows.length ? ['Historical intake reference found'] : []),
        ...(entries.some((e) => e.prerelease) ? ['Pre-release; separate from stable releases'] : []),
        ...similar.map((s) => s.event + ' — ' + s.reason),
      ];
      return {
        id,
        decision,
        staleLink,
        status,
        route,
        entries,
        publisherHints,
        entities,
        sources,
        intakeRows,
        reports: news.map((n) => n.id),
        events,
        similar,
        reasons,
        version,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
export type Group = ReturnType<typeof groupCandidates>[number];
export function analyze(state: State, refs = referenceData()) {
  const groups = groupCandidates(
    state.candidates,
    refs.archive,
    refs.feeds,
    refs.library,
    state.decisions,
    refs.retired,
  );
  const byRoute = Object.fromEntries(
    Object.entries(Object.groupBy(groups, (g) => g.route)).map(([k, v]) => [k, v!.length]),
  );
  return {
    revision: refs.revision,
    observations: Object.keys(state.candidates).length,
    groups,
    holds: state.holds,
    summary: { groups: groups.length, byRoute, holds: state.holds.length },
  };
}
