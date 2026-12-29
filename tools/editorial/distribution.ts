import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { type Language } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';
import { datasetFormat, editionLanguages } from '../../site/src/lib/record-keys';
import { channels, formats } from '../../site/src/lib/subscriptions';
import { groups } from './batch';
import type { Edition, Entry } from './history';

export function siteAddress() {
  const origin = new URL(process.env.SITE_ORIGIN ?? 'http://127.0.0.1:4321');
  if (
    !['http:', 'https:'].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  )
    throw new Error('SITE_ORIGIN must be an HTTP(S) origin without a path');
  const base = (process.env.SITE_BASE ?? '/').replace(/\/$/, '');
  if (base && !/^\/[\w-]+(?:\/[\w-]+)*$/.test(base)) throw new Error('Invalid SITE_BASE');
  return { origin: origin.origin, base, site: origin.origin + base + '/' };
}

export const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
export function write(file: string, contents: string) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

const xml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
export function csvCell(value: unknown) {
  const raw = String(value ?? '');
  // Quoting alone does not stop a spreadsheet interpreting a formula.
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}

type Stamp = { revision: number; updatedAt: string };
export function stamps(edition: Edition, log: Entry[]) {
  const versions = new Map<string, Stamp>();
  for (const [name, { snapshot }] of edition.active) {
    const revision = edition.bases.get(name)!;
    const updatedAt = log[revision - 1].createdAt;
    for (const group of groups)
      for (const row of snapshot.data[group]) {
        if ((versions.get(row.id)?.revision ?? 0) < revision) versions.set(row.id, { revision, updatedAt });
      }
  }
  return versions;
}

function feeds(out: string, site: string, edition: Edition, lang: Language, versions: Map<string, Stamp>) {
  const tag = edition.legacy ? lang : languageTags[lang];
  const sources = new Map(edition.data.sources.map((s) => [s.id, s]));
  const updated = edition.last!.createdAt;
  for (const scope of channels(edition.data, lang)) {
    const home = site + lang + '/' + scope.path;
    const path = lang + '/' + scope.directory;
    const title = 'Open Silicon · ' + scope.label;
    const items = scope.reports.map((report) => {
      const source = sources.get(report.source)!;
      const link = site + lang + '/news/' + report.id + '/';
      return {
        id: link,
        url: link,
        external_url: source.url,
        title: report.title[lang],
        content_text: report.summary[lang],
        date_modified: versions.get(report.id)!.updatedAt,
        authors: [{ name: source.author }],
        _archive: { id: report.id, events: report.events, source: source.id, sourceDate: source.published },
      };
    });
    for (const format of formats) {
      const url = site + path + format.file;
      const save = (body: string) => write(join(out, path, format.file), body);
      if (format.name === 'JSON Feed') {
        save(
          json({
            version: 'https://jsonfeed.org/version/1.1',
            title,
            language: tag,
            home_page_url: home,
            feed_url: url,
            items,
          }),
        );
      } else if (format.name === 'Atom') {
        const entries = items.map(
          (item) => `<entry>
<id>${xml(item.id)}</id><title>${xml(item.title)}</title>
<link href="${xml(item.url)}"/><link rel="related" href="${xml(item.external_url)}"/>
<updated>${item.date_modified}</updated><author><name>${xml(item.authors[0].name)}</name></author>
<summary>${xml(item.content_text)}</summary></entry>`,
        );
        save(`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${tag}">
<id>${xml(url)}</id><title>${xml(title)}</title><updated>${updated}</updated>
<author><name>Open Silicon</name></author><link href="${xml(home)}"/><link rel="self" href="${xml(url)}"/>
${entries.join('\n')}
</feed>\n`);
      } else {
        const entries = items.map(
          (item) => `<item><title>${xml(item.title)}</title><link>${xml(item.url)}</link>
<guid isPermaLink="true">${xml(item.id)}</guid><description>${xml(item.content_text)}</description>
<dc:creator>${xml(item.authors[0].name)}</dc:creator><dc:source>${xml(item.external_url)}</dc:source>
${item._archive.sourceDate ? '<dc:date>' + item._archive.sourceDate + '</dc:date>' : ''}</item>`,
        );
        save(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<title>${xml(title)}</title><language>${tag}</language><link>${xml(home)}</link><description>${xml(title)}</description>
<atom:link rel="self" href="${xml(url)}" type="application/rss+xml"/>
<lastBuildDate>${new Date(updated).toUTCString()}</lastBuildDate>
${entries.join('\n')}
</channel></rss>\n`);
      }
    }
  }
}

function sitemap(site: string, paths: string[], edition: Edition) {
  const {legacy} = edition;
  const locales = editionLanguages(edition);
  const entries = paths.map((path) => {
    const slash = path.indexOf('/');
    if (slash < 0 || !locales.some(lang => lang === path.slice(0, slash))) throw Error('Invalid language path ' + path);
    const localized = locales.map(
      (lang) => `<xhtml:link rel="alternate" hreflang="${legacy ? lang : languageTags[lang]}" href="${xml(site + lang + path.slice(slash))}"/>`,
    );
    return '<url><loc>' + xml(site + path) + '</loc>' + localized.join('') + '</url>';
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>\n`;
}

export function publicFiles(out: string, edition: Edition, paths: string[], log: Entry[]) {
  const { site, base } = siteAddress();
  const { data, wiki, last, legacy } = edition;
  const locales = editionLanguages(edition);
  const stamp = { revision: last?.sequence ?? 0, updatedAt: last?.createdAt ?? null };
  const versions = stamps(edition, log);
  const totals = {
    pages: paths.length,
    events: data.events.length,
    news: data.news.length,
    entities: data.entities.length,
  };
  write(
    join(out, 'manifest.json'),
    json({
      ...stamp,
      ...(legacy ? {} : { format: edition.trilingual ? 'trilingual' : datasetFormat }),
      languages: locales,
      totals,
      records: groups.flatMap((group) => data[group].map((row) => row.id)),
      pages: paths.map((path) => base + '/' + path),
    }),
  );
  const api = join(out, 'api/v1');
  // v94 adds the full location review. Omit indentation from the shared
  // query snapshot, retaining the exact historical encoding for old pins.
  const archive = { ...stamp, totals, ...data, wiki, versions: Object.fromEntries(versions) };
  write(join(api, 'archive.json'), stamp.revision < 94 ? json(archive) : JSON.stringify(archive)+'\n');
  write(join(out, 'sitemap.xml'), sitemap(site, paths, edition));
  if (!last) return;
  const source = new Map(data.sources.map((s) => [s.id, s.url]));
  for (const group of groups) {
    const rows = data[group].map((item) => {
      const ids = 'sources' in item ? item.sources : 'source' in item ? [item.source] : [item.id];
      return { ...item, ...versions.get(item.id)!, sourceUrls: ids.map((id) => source.get(id)!) };
    });
    write(join(api, group + '.json'), json({ ...stamp, items: rows }));
    if (group === 'entities')
      write(
        join(api, 'projects.json'),
        json({ ...stamp, items: rows.filter((row) => 'kind' in row && row.kind === 'project') }),
      );
    if (group !== 'entities' && group !== 'events') continue;
    const header = [
      'id',
      'kind',
      'zh',
      'en',
      'summary_zh',
      'summary_en',
      'on',
      'end',
      'entity',
      'source_ids',
      'source_urls',
      'revision',
      'updated_at',
      ...(legacy ? [] : ['zh-tw', 'summary_zh-tw']),
      ...(locales.includes('ja') ? ['ja', 'summary_ja'] : []),
    ];
    const csv = [header.map(csvCell).join(',')];
    for (const row of rows) {
      if (!('aliases' in row || 'on' in row)) throw new Error('Unexpected export record');
      const title = 'aliases' in row ? row.name : row.title;
      const summary = 'aliases' in row ? row.intro : row.summary;
      csv.push(
        [
          row.id,
          row.kind,
          title.zh,
          title.en,
          summary.zh,
          summary.en,
          ...('on' in row ? [row.on, row.end, row.entity] : ['', '', '']),
          row.sources.join(' '),
          row.sourceUrls.join(' '),
          row.revision,
          row.updatedAt,
          ...(legacy ? [] : [title['zh-tw'], summary['zh-tw']]),
          ...(locales.includes('ja') ? [title.ja, summary.ja] : []),
        ]
          .map(csvCell)
          .join(','),
      );
    }
    write(join(api, group + '.csv'), '\uFEFF' + csv.join('\r\n') + '\r\n');
    write(join(api, group + '.jsonl'), rows.map((row) => JSON.stringify(row) + '\n').join(''));
  }
  if (!edition.active.size) return;
  for (const lang of locales) {
    write(
      join(out, lang, 'sitemap.xml'),
      sitemap(
        site,
        paths.filter((p) => p.startsWith(lang + '/')),
        edition,
      ),
    );
    feeds(out, site, edition, lang, versions);
  }
}
