import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadArchive } from './archive';
import { compileLibrary } from './migration/export';
import { normalize } from './migration/parse';

const args = process.argv.slice(2);
if (args.some((a) => a !== '--check')) throw new Error('Usage: pnpm migrate [--check]');
const check = args.includes('--check');
const { artifacts, manifest } = compileLibrary(readFileSync('info.md', 'utf8'), loadArchive());
const changed: string[] = [];
const dir = 'data/library';
if (existsSync(dir)) {
  const extra = readdirSync(dir).filter((file) => !Object.hasOwn(artifacts, dir + '/' + file));
  if (extra.length) throw new Error('Unexpected files in generated directory: ' + extra.join(', '));
}
for (const [path, body] of Object.entries(artifacts)) {
  if (existsSync(path) && normalize(readFileSync(path, 'utf8')) === body) continue;
  changed.push(path);
  if (check) continue;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body, 'utf8');
}
if (check && changed.length)
  throw new Error('Run pnpm migrate, then review changed files: ' + changed.join(', '));
console.log(
  `${manifest.records} rows / ${manifest.coverage.total} lines / ${manifest.entries} editorial entries / ${manifest.distinctSources} sources`,
);
console.log('Review:', manifest.checks, '· Files changed:', changed.length);
