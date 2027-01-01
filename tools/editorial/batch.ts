import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { archiveSchema, legacyArchiveSchema, trilingualArchiveSchema, languages, detailFields, type EventDetail, type Archive, type Language } from '../../schemas/archive';
import { validateArchive } from '../archive';

export const slug = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
export const hash = z.string().regex(/^[a-f0-9]{64}$/);
export const groups = archiveSchema.keyof().options;
export const read = (file: string) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const unique = (items: string[]) => new Set(items).size === items.length;
const label = z.string().trim().min(1);
const batch = z.strictObject({
  name: slug,
  records: z.array(slug).min(1).refine(unique, 'Duplicate batch member'),
});
export type Batch = z.infer<typeof batch>;

// One parsed copy per fixed input path, independent of the number of batches.
// Read every time. Content equality, never timestamp or file size, permits reuse.
const parsedInputs = new Map<string, { text: string; value: unknown }>();
function yamlInput(root: string, file: string) {
  const text = read(join(root, file));
  let cached = parsedInputs.get(file);
  if (!cached || cached.text !== text) {
    cached = { text, value: parse(text) };
    parsedInputs.set(file, cached);
  }
  return structuredClone(cached.value);
}

export function batches(root: string) {
  const items = z.array(batch).parse(yamlInput(root, 'editorial/batches.yaml'));
  if (!unique(items.map((i) => i.name))) throw new Error('Duplicate batch name');
  return items;
}

export function glossary(root: string) {
  const terms = z
    .array(z.strictObject({ zh: label, 'zh-tw': label, en: label, ja: label, aliases: z.array(label) }))
    .min(1)
    .parse(yamlInput(root, 'editorial/glossary.yaml'));
  if (!unique(terms.map((t) => t.zh))) throw new Error('Duplicate glossary term');
  return terms;
}

export function digest(value: unknown) {
  return createHash('sha256')
    .update(
      JSON.stringify(value, (_key, v) =>
        v && typeof v === 'object' && !Array.isArray(v)
          ? Object.fromEntries(
              Object.keys(v)
                .sort()
                .map((key) => [key, v[key]]),
            )
          : v,
      ),
    )
    .digest('hex');
}

// Bind both text and rendering assets. Hash binary fonts as bytes, not UTF-8.
export function insightCopy(root: string) {
  const path = join(root,'data/insights.yaml');
  return existsSync(path) ? read(path) : null;
}

export function profileCopy(root: string) {
  const path = join(root,'data/profiles.yaml');
  return existsSync(path) ? read(path) : null;
}

export function interfaceRevision(root: string, copy = insightCopy(root), profiles = profileCopy(root)) {
  const dir = join(root, 'site/src');
  const paths = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => /\.(astro|tsx|ts|css|woff2?|ttf|otf)$/.test(path))
    .sort();
  const files = paths.map((path) => [path, /\.(woff2?|ttf|otf)$/.test(path)
    ? createHash('sha256').update(readFileSync(join(dir, path))).digest('hex')
    : read(join(dir, path))]);
  if (copy !== null) files.push(['data/insights.yaml',copy]);
  if (profiles !== null) files.push(['data/profiles.yaml',profiles]);
  return digest(files);
}

export const legacySnapshotSchema = z.strictObject({
  name: slug,
  data: legacyArchiveSchema,
  wiki: z.record(z.string(), z.strictObject({ zh: label, en: label })),
  glossary: hash,
  ui: hash,
});
export const trilingualSnapshotSchema = legacySnapshotSchema.extend({
  data: trilingualArchiveSchema,
  wiki: z.record(z.string(), z.strictObject({ zh: label, 'zh-tw': label, en: label })),
});
export const snapshotSchema = trilingualSnapshotSchema.extend({
  data: archiveSchema,
  wiki: z.record(z.string(), trilingualSnapshotSchema.shape.wiki.valueType.extend({ ja: label })),
});
export type Snapshot = z.infer<typeof snapshotSchema>;
export type PublishedSnapshot = Snapshot | z.infer<typeof trilingualSnapshotSchema> | z.infer<typeof legacySnapshotSchema>;

// Each valid batch contains at least one entity. Strict snapshot parsing rules
// out a mixture of language sets within it.
export function legacySnapshot(snapshot: PublishedSnapshot) {
  const first = snapshot.data.entities[0];
  return !!first && !Object.hasOwn(first.name, 'zh-tw');
}
export function trilingualSnapshot(snapshot: PublishedSnapshot) {
  const first = snapshot.data.entities[0];
  return !!first && Object.hasOwn(first.name, 'zh-tw') && !Object.hasOwn(first.name, 'ja');
}
type Group = keyof Archive;
export type Draft = { group: Group; index: number; row: Record<string, unknown> & { id: string } };

export function drafts(root: string): Map<string, Draft> {
  const rows = new Map<string, Draft>();
  for (const group of groups) {
    const file = 'data/' + group + '.yaml';
    const list = z.array(z.looseObject({ id: slug })).parse(yamlInput(root, file));
    list.forEach((row, index) => {
      if (rows.has(row.id)) throw new Error(file + ': duplicate ID ' + row.id);
      rows.set(row.id, { group, index, row });
    });
  }
  return rows;
}

export function article(root: string, id: string, lang: Language) {
  const file = join(root, 'content/wiki', slug.parse(id), lang + '.md');
  return existsSync(file) ? read(file).trim() : '';
}

export function social(url: string) {
  const host = new URL(url).hostname;
  return /(^|\.)(x\.com|twitter\.com|linkedin\.com|bsky\.app|mastodon\.social|weibo\.com)$/.test(host);
}

export function checkSnapshot(snapshot: PublishedSnapshot, requireChecked = true) {
  const data = validateArchive(snapshot.data, legacySnapshot(snapshot), trilingualSnapshot(snapshot));
  if (!data.entities.length) throw new Error(snapshot.name + ': a publication batch needs a project');
  const keys = Object.keys(snapshot.wiki);
  if (data.entities.length !== keys.length || data.entities.some((p) => !Object.hasOwn(snapshot.wiki, p.id))) {
    throw new Error(snapshot.name + ': wiki and entity IDs differ');
  }
  const pending = data.sources.filter((s) => s.verification !== 'checked').map((s) => s.id);
  if (requireChecked && pending.length) throw new Error('Evidence pending: ' + pending.join(', '));
}

// Select before validating. A missing translation outside the requested batch
// cannot contaminate this batch. References are never auto-promoted.
export function prepare(root: string, selection: Batch, requireChecked = true): Snapshot {
  return selectDraft(root, selection, requireChecked, drafts(root));
}

// Reuse the YAML, glossary and UI fingerprints within one synchronous scan. A later scan
// and every review or publication must observe the files on disk again.
export function draftInspector(root: string, requireChecked = false) {
  let rows: ReadonlyMap<string, Draft> | undefined;
  let shared: Pick<Snapshot, 'glossary' | 'ui'> | undefined;
  return (selection: Batch) => {
    rows ??= drafts(root);
    shared ??= { glossary: digest(glossary(root)), ui: interfaceRevision(root) };
    return selectDraft(root, selection, requireChecked, rows, shared);
  };
}

export function selectDraft(
  root: string,
  selection: Batch,
  requireChecked: boolean,
  rows: ReadonlyMap<string, Draft>,
  shared?: Pick<Snapshot, 'glossary' | 'ui'>,
): Snapshot {
  const selected = selection.records.map((id) => {
    const item = rows.get(id);
    if (!item) throw new Error(selection.name + ': missing record ' + id);
    return item;
  });
  const data = validateArchive(
    Object.fromEntries(
      groups.map((group) => [group, selected.filter((r) => r.group === group).map((r) => r.row)]),
    ),
  );
  const wiki: Snapshot['wiki'] = {};
  for (const { id } of data.entities) {
    const pair = { zh: article(root, id, 'zh'), 'zh-tw': article(root, id, 'zh-tw'), en: article(root, id, 'en'), ja: article(root, id, 'ja') };
    for (const lang of languages)
      if (!pair[lang]) throw new Error('Missing translation: content/wiki/' + id + '/' + lang + '.md');
    wiki[id] = pair;
  }
  const snapshot = snapshotSchema.parse({
    name: selection.name,
    data,
    wiki,
    glossary: shared?.glossary ?? digest(glossary(root)),
    ui: shared?.ui ?? interfaceRevision(root),
  });
  checkSnapshot(snapshot, requireChecked);
  return snapshot;
}

export const localizedFields = {
  sources: ['name'],
  entities: ['name', 'intro'],
  news: ['title', 'summary'],
  events: ['title', 'summary'],
  geography: ['name'],
  tapeouts: [],
  metrics: [],
} as const;

export function detailFacts(details: EventDetail[], append: (key: string, value: EventDetail['title']) => void) {
  return details.map(detail => {
    const facts: Partial<EventDetail> = { ...detail };
    for (const field of detailFields) {
      const value = detail[field];
      if (value) append('detail.' + detail.id + '.' + field, value);
      delete facts[field];
    }
    return facts;
  });
}

// Store independent fingerprints so an editor can see which side changed.
// Shared references and metadata are part of the fact revision.
export function revisions(snapshot: PublishedSnapshot) {
  const shared: unknown[] = [];
  const legacy = legacySnapshot(snapshot);
  const hasJapanese = !legacy && !trilingualSnapshot(snapshot);
  const copy: Record<Language, unknown[]> = { zh: [], 'zh-tw': [], en: [], ja: [] };
  const append = (id: string, field: string, text: Partial<Record<Language, string>>) => {
    for (const lang of languages) {
      if ((legacy && lang === 'zh-tw') || (!hasJapanese && lang === 'ja')) continue;
      copy[lang].push([id, field, text[lang]]);
    }
  };
  for (const group of groups)
    for (const row of snapshot.data[group]) {
      const facts: Record<string, unknown> = { ...row };
      if ('details' in row && row.details)
        facts.details = detailFacts(row.details, (key, value) => append(row.id, key, value));
      for (const field of localizedFields[group]) {
        const pair = facts[field] as Record<Language, string>;
        append(row.id, field, pair);
        delete facts[field];
      }
      if ('projectReview' in row && row.projectReview) {
        const {scope,locator,...evidence}=row.projectReview;
        append(row.id,'projectReview.scope',scope);
        append(row.id,'projectReview.locator',locator);
        facts.projectReview=evidence;
      }
      if ('coverage' in row && row.coverage) {
        facts.coverage=row.coverage.map(({claim,limit,...edge})=>{
          append(row.id,'coverage.'+edge.event+'.claim',claim);
          append(row.id,'coverage.'+edge.event+'.limit',limit);
          return edge;
        });
      }
      if ('designLinks' in row && row.designLinks) {
        facts.designLinks=row.designLinks.map(({name,note,...entry})=>{
          append(row.id,'design.'+entry.id+'.name',name);
          append(row.id,'design.'+entry.id+'.note',note);
          return entry;
        });
      }
      if (group === 'events' && 'placeReview' in row && row.placeReview) {
        const {note,...entry}=row.placeReview;
        append(row.id, 'placeReview.note', note);
        facts.placeReview=entry;
      }
      if (group === 'events' && 'contributions' in row && row.contributions) {
        facts.contributions = row.contributions.map(({ role, ...entry }) => {
          append(row.id, 'role.'+entry.actor, role);
          return entry;
        });
      }
      if (group === 'tapeouts' && 'progress' in row && row.progress) {
        facts.progress = row.progress.map(({ note, ...stage }) => {
          append(row.id, stage.stage, note);
          return stage;
        });
      }
      shared.push([group, facts]);
    }
  for (const [id, pair] of Object.entries(snapshot.wiki).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    append(id, 'body', pair);
  }
  return {
    facts: digest(shared),
    zh: digest(copy.zh),
    ...(legacy ? {} : { 'zh-tw': digest(copy['zh-tw']) }),
    en: digest(copy.en),
    ...(hasJapanese ? { ja: digest(copy.ja) } : {}),
    glossary: snapshot.glossary,
    ui: snapshot.ui,
  };
}
