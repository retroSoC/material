import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { archiveSchema, languages, type Archive } from '../schemas/archive';

export const baseline = 'b68c07ee6dde988c7bd29c81e10c86cc0c44afa0';

function at(collection: string, index: number, field: string) {
  return `data/${collection}.yaml[${index}].${field}`;
}

export function validateArchive(input: unknown): Archive {
  const result = archiveSchema.safeParse(input);
  if (!result.success) {
    throw new Error(result.error.issues.map(({path, message}) => {
      const [collection, index, ...rest] = path;
      const label = typeof index === 'number'
        ? at(String(collection), index, rest.join('.')) : `data/${String(collection)}.yaml`;
      return `${label}: ${message}`;
    }).join('\n'));
  }

  const data = result.data;
  const errors: string[] = [];
  const ids = new Map<string, string>();
  for (const [group, rows] of Object.entries(data)) {
    rows.forEach((row, index) => {
      const path = at(group, index, 'id');
      const existing = ids.get(row.id);
      if (existing) errors.push(`${path}: duplicate ID ${row.id} (${existing})`);
      ids.set(row.id, path);
    });
  }

  function checkRefs(path: string, group: keyof Archive, refs: string[]) {
    if (new Set(refs).size !== refs.length) errors.push(`${path}: duplicate reference`);
    for (const ref of refs) {
      if (!data[group].some(row => row.id === ref)) {
        errors.push(`${path}: unknown ${group} ID "${ref}"`);
      }
    }
  }

  for (const group of ['entities', 'events', 'tapeouts', 'metrics', 'geography'] as const) {
    data[group].forEach((row, i) => checkRefs(at(group, i, 'sources'), 'sources', row.sources));
  }
  data.entities.forEach((entity, i) => {
    if (entity.silicon && !entity.sources.includes(entity.silicon.source)) {
      errors.push(`${at('entities', i, 'silicon.source')}: measurement must cite an entity source`);
    }
  });
  data.events.forEach((event, i) => {
    checkRefs(at('events', i, 'entity'), 'entities', [event.entity]);
    if (event.location) checkRefs(at('events', i, 'location'), 'geography', [event.location]);
    if (event.shuttle) checkRefs(at('events', i, 'shuttle'), 'tapeouts', [event.shuttle]);
    if (event.end && (event.end.length !== event.on.length || event.end < event.on)) {
      errors.push(`${at('events', i, 'end')}: invalid interval or mixed precision`);
    }
  });
  data.news.forEach((item, i) => {
    checkRefs(at('news', i, 'source'), 'sources', [item.source]);
    checkRefs(at('news', i, 'events'), 'events', item.events);
  });
  const shuttles = new Map(data.tapeouts.map(row => [row.id, row]));
  data.tapeouts.forEach((row, i) => {
    if (!row.parent) return;
    const path = at('tapeouts', i, 'parent');
    checkRefs(path, 'tapeouts', [row.parent]);
    const visited = new Set([row.id]);
    let parent: string | undefined = row.parent;
    while (parent) {
      if (visited.has(parent)) {
        errors.push(`${path}: circular shuttle reference`);
        break;
      }
      visited.add(parent);
      parent = shuttles.get(parent)?.parent;
    }
  });
  const measures = new Set<string>();
  data.metrics.forEach((row, i) => {
    const path = at('metrics', i, 'shuttle');
    checkRefs(path, 'tapeouts', [row.shuttle]);
    const key = row.shuttle + '/' + row.measure;
    if (measures.has(key)) errors.push(`${path}: duplicate measure ${key}`);
    measures.add(key);
    if (shuttles.get(row.shuttle)?.status !== 'submitted') {
      errors.push(`${path}: only submitted sample runs contribute to submission counts`);
    }
  });
  if (errors.length) throw new Error(errors.join('\n'));
  return data;
}

export function loadArchive(read = (file: string) => readFileSync(file, 'utf8')) {
  const records = archiveSchema.keyof().options.map(group => {
    const file = 'data/' + group + '.yaml';
    try {
      return [group, parse(read(file))];
    } catch (error) {
      throw new Error(`${file}: ${error}`);
    }
  });
  return validateArchive(Object.fromEntries(records));
}

export function readWiki(data: Archive, root = process.cwd()) {
  const dir = join(root, 'content', 'wiki');
  const articles: Record<string, string> = {};
  for (const entity of data.entities) {
    for (const lang of languages) {
      const file = `${entity.id}/${lang}.md`;
      const body = readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n').trim();
      if (!body) throw new Error(`content/wiki/${file}: empty translation`);
      articles[file] = body;
    }
  }
  for (const path of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    if (path.endsWith('.md') && !Object.hasOwn(articles, path.replaceAll('\\', '/'))) {
      throw new Error(`content/wiki/${path}: unexpected translation or unknown entity`);
    }
  }
  return articles;
}

// The preview is reviewed as one small batch. No digest grants publication.
export function reviewKey(data: Archive, articles: Record<string, string>) {
  return createHash('sha256').update(JSON.stringify([data, articles])).digest('hex');
}
