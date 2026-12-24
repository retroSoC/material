import type { Generator } from './repair.ts';

const migration = new Set([
  'docs/migration-report.md', 'data/library/manifest.json', 'data/library/review.json',
  'data/library/mapping.tsv', ...['account', 'context', 'detail', 'entries', 'measurements',
    'metric', 'milestone', 'sources', 'tapeout'].map(name => 'data/library/' + name + '.jsonl'),
]);

export function allowedOutput(path: string, generator: Generator) {
  return generator === 'schema' ? path === 'schemas/archive.schema.json' : migration.has(path);
}
