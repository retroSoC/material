import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { archiveSchema, languages, type Archive, type Language } from '../../schemas/archive';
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
    .array(z.strictObject({ zh: label, en: label, aliases: z.array(label) }))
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

// UI copy (including accessibility labels) participates in the review revision.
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
    .filter((path) => /\.(astro|tsx|ts)$/.test(path))
    .sort();
  const files = paths.map((path) => [path, read(join(dir, path))]);
  if (copy !== null) files.push(['data/insights.yaml',copy]);
  if (profiles !== null) files.push(['data/profiles.yaml',profiles]);
  return digest(files);
}

export const snapshotSchema = z.strictObject({
  name: slug,
  data: archiveSchema,
  wiki: z.record(z.string(), z.strictObject({ zh: label, en: label })),
  glossary: hash,
  ui: hash,
});
export type Snapshot = z.infer<typeof snapshotSchema>;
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

export function checkSnapshot(snapshot: Snapshot, requireChecked = true) {
  const data = validateArchive(snapshot.data);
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
export function draftInspector(root: string) {
  let rows: ReadonlyMap<string, Draft> | undefined;
  let shared: Pick<Snapshot, 'glossary' | 'ui'> | undefined;
  return (selection: Batch) => {
    rows ??= drafts(root);
    shared ??= { glossary: digest(glossary(root)), ui: interfaceRevision(root) };
    return selectDraft(root, selection, false, rows, shared);
  };
}

function selectDraft(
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
    const pair = { zh: article(root, id, 'zh'), en: article(root, id, 'en') };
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

// Store independent fingerprints so an editor can see which side changed.
// Shared references and metadata are part of the fact revision.
export function revisions(snapshot: Snapshot) {
  const shared: unknown[] = [];
  const copy: { zh: unknown[]; en: unknown[] } = { zh: [], en: [] };
  for (const group of groups)
    for (const row of snapshot.data[group]) {
      const facts: Record<string, unknown> = { ...row };
      for (const field of localizedFields[group]) {
        const pair = facts[field] as Record<Language, string>;
        for (const lang of languages) copy[lang].push([row.id, field, pair[lang]]);
        delete facts[field];
      }
      if (group === 'events' && 'placeReview' in row && row.placeReview) {
        const {note,...entry}=row.placeReview;
        for (const lang of languages) copy[lang].push([row.id, 'placeReview.note', note[lang]]);
        facts.placeReview=entry;
      }
      if (group === 'events' && 'contributions' in row && row.contributions) {
        facts.contributions = row.contributions.map(({ role, ...entry }) => {
          for (const lang of languages) copy[lang].push([row.id, 'role.'+entry.actor, role[lang]]);
          return entry;
        });
      }
      if (group === 'tapeouts' && 'progress' in row && row.progress) {
        facts.progress = row.progress.map(({ note, ...stage }) => {
          for (const lang of languages) copy[lang].push([row.id, stage.stage, note[lang]]);
          return stage;
        });
      }
      shared.push([group, facts]);
    }
  for (const [id, pair] of Object.entries(snapshot.wiki).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    for (const lang of languages) copy[lang].push([id, 'body', pair[lang]]);
  }
  return {
    facts: digest(shared),
    zh: digest(copy.zh),
    en: digest(copy.en),
    glossary: snapshot.glossary,
    ui: snapshot.ui,
  };
}
