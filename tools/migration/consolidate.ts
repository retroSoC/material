import type { Archive } from '../../schemas/archive';
import { digest, sourceKey, type Library, type RecordRow } from './parse';
import { identities, previewLinks, runLinks, topics } from './links';
import { readDate } from './dates';

export type Entry = {
  id: string;
  type: 'topic' | 'run' | 'identity' | 'material';
  label: string;
  date?: string;
  records: string[];
  sources: string[];
  preview: string[];
};

export function consolidate(library: Library, preview: Archive) {
  const byLine = new Map(library.records.map((row) => [row.start, row]));
  const previewIds = new Set(Object.values(preview).flatMap((rows) => rows.map((r) => r.id)));
  const entries = new Map<string, Entry>();
  const destinations = new Map<number, string[]>();
  const sources = new Map(library.sources.map((s) => [s.key, s]));
  const previewSources = new Map<string, string>();
  for (const ref of preview.sources) {
    const target = sources.get(sourceKey(ref.url));
    if (!target) continue;
    const previous = previewSources.get(target.id);
    if (previous && previous !== ref.id)
      throw new Error(`duplicate intake source: ${previous} and ${ref.id} point to ${target.id}`);
    previewSources.set(target.id, ref.id);
  }

  function attach(id: string, type: Entry['type'], label: string, lines: number[], date?: string) {
    const entry =
      entries.get(id) ??
      ({
        id,
        type,
        label,
        date,
        records: [],
        sources: [],
        preview: previewLinks[id] ?? [],
      } as Entry);
    if (entry.type !== type || entry.label !== label || entry.date !== date)
      throw new Error('entry collision: ' + id);
    if (date) readDate(date);
    for (const line of lines) {
      const row = byLine.get(line);
      if (!row || (row.kind === 'account') !== (type === 'identity'))
        throw new Error('bad record pointer: ' + line);
      if (entry.records.includes(row.id)) throw new Error('duplicate assignment: ' + id + ' at ' + line);
      entry.records.push(row.id);
      const links = destinations.get(line) ?? [];
      links.push(id);
      destinations.set(line, links);
      for (const ref of row.sources) if (!entry.sources.includes(ref)) entry.sources.push(ref);
    }
    entries.set(id, entry);
  }

  for (const [id, label, lines, date] of topics) attach(id, 'topic', label, lines, date);
  for (const [id, label, lines] of identities) attach(id, 'identity', label, lines);
  for (const row of library.records) {
    if (row.kind === 'tapeout') {
      attach(row.name.toLowerCase(), 'run', row.name, [row.start, ...(runLinks[row.name] ?? [])]);
    }
  }
  for (const row of library.records) {
    if (destinations.has(row.start)) continue;
    if (row.kind === 'account') {
      if (row.handles.length) {
        for (const handle of row.handles) attach('x-' + handle.slice(1), 'identity', handle, [row.start]);
      } else {
        attach('profile-' + digest(row.label).slice(0, 16), 'identity', row.label, [row.start]);
      }
    } else if (row.kind === 'detail') {
      // A source URL alone is not an event identifier. Only exact copies can
      // automatically share a material when there is no editorial decision.
      const key = digest(JSON.stringify([row.date.raw, row.author, row.sources, row.summary]));
      attach('item-' + key.slice(0, 16), 'material', row.author, [row.start]);
    } else {
      throw new Error('unreviewed cross-section row: ' + row.start);
    }
  }

  for (const id of Object.keys(previewLinks)) {
    const entry = entries.get(id);
    if (!entry || entry.preview.some((ref) => !previewIds.has(ref)))
      throw new Error('stale preview link: ' + id);
  }
  const records = library.records.map((row) => ({ ...row, targets: destinations.get(row.start)! }));
  const handles = new Map(
    [...entries.values()]
      .filter((e) => e.type === 'identity' && e.label.startsWith('@'))
      .map((e) => [e.label, e.id]),
  );
  const sourceIndex = library.sources.map((s) => {
    const authors =
      s.channel === 'x' ? s.urls.map((u) => '@' + new URL(u).pathname.split('/')[1].toLowerCase()) : [];
    const indexRefs = [...new Set(authors.map((h) => handles.get(h)).filter((id): id is string => !!id))];
    return { ...s, preview: previewSources.get(s.id), indexRefs };
  });
  return { records, entries: [...entries.values()], sources: sourceIndex };
}

export type Catalog = ReturnType<typeof consolidate>;

export function rowText(row: RecordRow) {
  switch (row.kind) {
    case 'milestone':
    case 'detail':
      return row.summary;
    case 'metric':
      return row.value;
    case 'account':
      return row.label;
    case 'tapeout':
      return row.name;
  }
}

// Similar wording across independently linked topics is a review hint only.
// Character trigrams work with both CJK and Latin text without a tokenizer.
export function nearMatches(records: Catalog['records']) {
  const texts = records
    .filter((r) => r.kind === 'milestone' || r.kind === 'detail')
    .map((row) => {
      const value = rowText(row)
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '');
      return { row, grams: new Set(Array.from({ length: value.length - 2 }, (_, i) => value.slice(i, i + 3))) };
    });
  const pairs: { lines: number[]; score: number }[] = [];
  for (let i = 0; i < texts.length; i++) {
    const a = texts[i];
    if (a.grams.size < 16) continue;
    for (let j = i + 1; j < texts.length; j++) {
      const b = texts[j];
      if (b.grams.size < 16 || a.row.targets.some((id) => b.row.targets.includes(id))) continue;
      const [small, large] = a.grams.size < b.grams.size ? [a.grams, b.grams] : [b.grams, a.grams];
      if (small.size / large.size < 0.45) continue;
      let common = 0;
      for (const token of small) if (large.has(token)) common++;
      const score = (2 * common) / (small.size + large.size);
      if (score >= 0.5) pairs.push({ lines: [a.row.start, b.row.start], score: Number(score.toFixed(3)) });
    }
  }
  return pairs;
}
