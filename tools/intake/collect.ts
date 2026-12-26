import { z } from 'zod';
import { digest, sourceKey } from '../migration/parse';
import {
  feedSchema,
  holdSchema,
  observationSchema,
  windowSchema,
  type Feed,
  type Window,
  type Hold,
  type Observation,
} from '../../schemas/intake';
import { articleUrl, type Read } from './http';
import { clean, day, blogPage, tinyArticle, tinyList, xmlItems } from './parse';

export interface Batch {
  rows: Observation[];
  holds: Hold[];
  etag?: string;
  unchanged?: boolean;
  incomplete?: boolean;
  note?: string;
}

const release = z.object({
  id: z.int().positive(),
  html_url: z.string(),
  tag_name: z.string().min(1),
  name: z.string().nullable(),
  body: z.string().nullable(),
  prerelease: z.boolean(),
  published_at: z.iso.datetime(),
  updated_at: z.iso.datetime().optional(),
});

export function observation(item: Omit<Observation, 'fingerprint'>, content: string): Observation {
  const title = clean(item.title);
  const fingerprint = digest(
    JSON.stringify([sourceKey(item.url), title, item.published, item.prerelease ?? false, clean(content)]),
  );
  return observationSchema.parse({ ...item, title, fingerprint });
}

function inside(date: string | undefined, window: Window) {
  return !!date && date >= window.since && date <= window.until;
}

async function releases(feed: Feed, window: Window, read: Read): Promise<Batch> {
  const rows: Observation[] = [];
  let received = 0;
  for (let page = 1; page <= 10; page++) {
    const result = await read(feed.url + '?per_page=100&page=' + page);
    const entries = z.array(z.looseObject({ draft: z.boolean() })).parse(JSON.parse(result.text));
    received += entries.length;
    for (const entry of entries) {
      if (entry.draft) continue;
      const raw = release.parse(entry);
      const published = day(raw.published_at);
      const updated = raw.updated_at ? day(raw.updated_at) : undefined;
      if (!inside(published, window) && !inside(updated, window)) continue;
      const title = raw.name?.trim() || raw.tag_name;
      rows.push(
        observation(
          {
            feed: feed.id,
            nativeId: String(raw.id),
            url: articleUrl(feed, raw.html_url),
            title,
            language: 'en',
            published,
            updated,
            prerelease: raw.prerelease,
          },
          [raw.tag_name, raw.body].join(' '),
        ),
      );
    }
    if (!result.next) {
      if (!received) throw Error('Empty release endpoint');
      return { rows, holds: [] };
    }
  }
  throw Error('GitHub pagination limit reached');
}

async function syndication(feed: Feed, window: Window, read: Read, etag?: string): Promise<Batch> {
  const result = await read(feed.url, etag);
  if (result.unchanged) return { rows: [], holds: [], etag, unchanged: true };
  const header: { id?: string; updated?: string } = {};
  const entries = xmlItems(result.text, header);
  // A daily Atom channel may have a valid envelope but no announcements.
  // Keep its successful cursor for catch-up. This is not evidence of coverage.
  if (
    !entries.length &&
    feed.adapter === 'papers' &&
    /^https?:\/\/rss\.arxiv\.org\/atom\/cs\.AR$/.test(header.id?.trim() ?? '') &&
    header.updated
  ) {
    return {
      rows: [],
      holds: [],
      incomplete: true,
      note: 'No announcements in arXiv envelope dated ' + day(header.updated) + '; cursor retained',
    };
  }
  if (!entries.length) throw Error('Empty syndication feed');
  const batch: Batch = { rows: [], holds: [], etag: result.etag };
  const days: string[] = [];
  for (const entry of entries) {
    const title = clean(entry.title ?? '');
    const published = entry.pubdate || entry.published ? day(entry.pubdate || entry.published) : undefined;
    const updated = entry.updated ? day(entry.updated) : undefined;
    if (published) days.push(published);
    if (!published && !updated) throw Error('Missing publication and update dates');
    if (!inside(published, window) && !inside(updated, window)) continue;
    if (!entry.link || !title) {
      batch.holds.push(
        holdSchema.parse({
          feed: feed.id,
          title: title || 'Untitled',
          identity:
            entry.guid || entry.id
              ? digest(JSON.stringify([feed.id, clean(entry.guid || entry.id)]))
              : undefined,
          endpoint: feed.url,
          reason: 'Missing title or link',
        }),
      );
      continue;
    }
    const url = articleUrl(feed, clean(entry.link));
    const paper =
      feed.adapter === 'papers' ? entry.id?.match(/^oai:arXiv\.org:(\d{4}\.\d{4,5})(v[1-9]\d*)$/) : null;
    if (
      feed.adapter === 'papers' &&
      (!paper || ![paper[1], paper[1] + paper[2]].includes(new URL(url).pathname.split('/').at(-1)!))
    )
      throw Error('Paper identity mismatch');
    batch.rows.push(
      observation(
        {
          feed: feed.id,
          nativeId: paper ? 'arxiv:' + paper[1] : clean(entry.guid || entry.id || sourceKey(url)),
          upstreamVersion: paper?.[2],
          url,
          title,
          language: 'en',
          published,
          updated,
        },
        (paper ? paper[2] + ' ' : '') +
          (entry['content:encoded'] || entry.content || entry.description || entry.summary || ''),
      ),
    );
  }
  if (days.length && days.sort()[0] > window.since)
    batch.note = 'Rolling feed starts ' + days[0] + '; older coverage unknown';
  return batch;
}

async function blog(
  feed: Extract<Feed, { adapter: 'xiangshan' }>,
  window: Window,
  read: Read,
): Promise<Batch> {
  const created = xmlItems((await read(feed.url)).text);
  const updated = xmlItems((await read(feed.updates)).text);
  if (!created.length || !updated.length) throw Error('Empty XiangShan feed');
  const batch: Batch = { rows: [], holds: [] };
  const groups = new Map<string, { created?: string; updated?: string; body: string; conflict?: boolean }>();
  const dates: string[] = [];
  for (const [field, entries] of [
    ['created', created],
    ['updated', updated],
  ] as const) {
    for (const entry of entries) {
      const title = clean(entry.title ?? '');
      if (!title) throw Error('Missing blog title');
      const date = day(entry.pubdate);
      if (field === 'created') dates.push(date);
      const group = groups.get(title) ?? { body: '' };
      if (group[field] && group[field] !== date) group.conflict = true;
      group[field] = date;
      group.body = entry.description || group.body;
      groups.set(title, group);
    }
  }
  const wanted = [...groups].filter(([, g]) => inside(g.created, window) || inside(g.updated, window));
  const index: ReturnType<typeof blogPage> = [];
  for (let i = 1; wanted.length && i <= 5; i++) {
    const url = feed.index + (i === 1 ? '' : 'page/' + i + '/');
    const result = await read(url);
    index.push(...blogPage(feed, result.text, url));
    if (!result.text.includes('page/' + (i + 1) + '/')) break;
  }
  for (const [title, g] of wanted) {
    const hits = index.filter((p) => p.title === title && (!g.created || p.published === g.created));
    if (g.conflict || hits.length !== 1) {
      batch.holds.push(
        holdSchema.parse({
          feed: feed.id,
          title,
          endpoint: feed.index,
          reason: 'Blog index missing, ambiguous or date mismatch',
        }),
      );
      continue;
    }
    const { url, published } = hits[0];
    batch.rows.push(
      observation(
        {
          feed: feed.id,
          nativeId: sourceKey(url),
          url,
          title,
          language: /[\u3400-\u9fff]/.test(title) ? 'zh' : 'en',
          published,
          updated: g.updated,
        },
        g.body,
      ),
    );
  }
  if (dates.sort()[0] > window.since)
    batch.note = 'Creation feed starts ' + dates[0] + '; older coverage unknown';
  return batch;
}

export async function collect(source: Feed, period: Window, read: Read, etag?: string): Promise<Batch> {
  const feed = feedSchema.parse(source);
  const window = windowSchema.parse(period);
  switch (feed.adapter) {
    case 'github':
      return releases(feed, window, read);
    case 'ecos': {
      const result = await read(feed.url, etag);
      if (result.unchanged) return { rows: [], holds: [], unchanged: true, etag };
      const posts = blogPage(feed, result.text, feed.url);
      return {
        rows: posts
          .filter((p) => inside(p.published, window))
          .map((p) =>
            observation(
              {
                feed: feed.id,
                nativeId: sourceKey(p.url),
                url: p.url,
                title: p.title,
                language: 'zh',
                published: p.published,
              },
              p.snippet,
            ),
          ),
        holds: [],
        etag: result.etag,
        note: 'Index excerpts only. Confirm full articles before editing.',
      };
    }
    case 'papers':
    case 'rss':
      return syndication(feed, window, read, etag);
    case 'xiangshan':
      return blog(feed, window, read);
    case 'website': {
      const links = tinyList(feed, (await read(feed.url)).text);
      const selected = links.filter((item) => inside(item.published, window));
      if (selected.length > 80) throw Error('Narrow the site window to 80 articles');
      const rows: Observation[] = [];
      for (const { url, published } of selected) {
        const post = tinyArticle((await read(url)).text);
        if (post.published !== published) throw Error('List and article disagree on publication date');
        rows.push(
          observation(
            { feed: feed.id, nativeId: sourceKey(url), title: post.title, url, published, language: 'en' },
            post.body,
          ),
        );
      }
      return { rows, holds: [] };
    }
  }
}
