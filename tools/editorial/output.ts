import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { rename } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { approvedIssues, insightPaths } from '../../site/src/lib/insights';
import { createIndex, close } from 'pagefind';
import { languages } from '../../schemas/archive';
import { programIndex } from '../../site/src/lib/programs';
import { digest, groups, interfaceRevision, insightCopy, profileCopy, read } from './batch';
import {writeSearchMaps} from './search-map';
import { candidates } from './review';
import { history, historyFile, issue, replay, type Action, type Edition } from './history';

import { json, publicFiles, siteAddress, write } from './distribution';
import { replayDataset } from '../dataset/replay';
import { writeDataset } from '../dataset/files';

// Build from an allowlisted source tree. Astro and Vite can never glob the
// draft Markdown, YAML, migration input or editorial forms during this build.
function render(root: string, stage: string, edition: Edition, profiles:string|null) {
  if (!edition.active.size) return {paths:[] as string[],issues:[]};
  if (edition.legacy || edition.trilingual) throw new Error('A full four-language review is required before publishing this interface.');
  const copy = insightCopy(root);
  if (edition.approvedUI !== interfaceRevision(root, copy, profiles)) {
    throw new Error('Interface copy has changed since review. Review the interface with a current batch.');
  }
  for (const part of ['site/src', 'site/public/licenses']) {
    cpSync(join(root, part), join(stage, part), { recursive: true });
  }
  for (const file of [
    'astro.config.mjs',
    'tsconfig.json',
    'tools/archive.ts',
    'tools/tapeouts.ts',
    'schemas/archive.ts',
    'site/public/mark.svg',
  ]) {
    mkdirSync(dirname(join(stage, file)), { recursive: true });
    copyFileSync(join(root, file), join(stage, file));
  }
  write(
    join(stage, 'site/src/lib/edition.ts'),
    'export const published = true;\nexport const publicRevision = ' + edition.last!.sequence + ';\nexport const publicOrigin = ' +
      JSON.stringify(siteAddress().origin) +
      ';\n',
  );
  // Only the server reads these signed labels. It resolves all links against the active edition.
  if (profiles !== null) write(join(stage,'data/profiles.yaml'),profiles);
  const issues = approvedIssues(edition.data, copy ?? '[]');
  write(join(stage, 'data/insights.yaml'), json(issues));
  for (const group of groups) write(join(stage, 'data', group + '.yaml'), json(edition.data[group]));
  for (const [id, body] of Object.entries(edition.wiki)) {
    for (const lang of languages) write(join(stage, 'content/wiki', id, lang + '.md'), body[lang] + '\n');
  }
  execFileSync(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build', '--silent'], {
    cwd: stage,
    encoding: 'utf8',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: 'inherit',
  });

  const dir = join(stage, 'dist');
  const paths = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((p) => p.endsWith('index.html') && p !== 'index.html')
    .map((p) => p.replaceAll('\\', '/').slice(0, -'index.html'.length))
    .sort();
  const routes = [
    '',
    'news/',
    'timeline/',
    'wiki/',
    'sources/',
    'resources/',
    'atlas/',
    'statistics/',
    'landscape/',
    'tapeouts/',
    ...insightPaths(issues),
    ...programIndex(edition.data).paths,
    ...edition.data.tapeouts.map(r => 'tapeouts/' + r.id + '/'),
    ...edition.data.entities.map((r) => 'wiki/' + r.id + '/'),
    ...edition.data.events.map((r) => 'events/' + r.id + '/'),
    ...edition.data.news.map((r) => 'news/' + r.id + '/'),
  ];
  const expected = languages.flatMap((lang) => routes.map((r) => lang + '/' + r)).sort();
  if (JSON.stringify(paths) !== JSON.stringify(expected))
    throw new Error('Unexpected or missing four-language HTML pages');
  return {paths,issues};
}

async function indexPages(out: string, paths: string[], revision:number) {
  if (!paths.length) return;
  try {
    const result = await createIndex();
    const index = result.index;
    if (!index || result.errors.length) throw new Error('Pagefind: ' + result.errors.join(', '));
    for (const path of paths) {
      const response = await index.addHTMLFile({
        url: '/' + path,
        content: read(join(out, path, 'index.html')),
      });
      if (response.errors.length) throw new Error(response.errors.join(', '));
    }
    const saved = await index.getFiles();
    if (saved.errors.length) throw new Error(saved.errors.join(', '));
    for (const file of saved.files) {
      const target = join(out, 'pagefind', file.path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, file.content);
    }
    writeSearchMaps(out,saved.files,siteAddress().base,revision);
    await index.deleteIndex();
  } finally {
    await close();
  }
}

// Windows indexers can briefly hold a handle to a newly created directory.
async function move(from: string, to: string) {
  for (let i = 0; ; i++) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      if (i === 6 || !['EPERM', 'EACCES', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? ''))
        throw error;
      await delay(40 * 2 ** i);
    }
  }
}

// Cache replacement always starts with an empty directory. In particular, a
// withdrawal cannot leave the previous HTML, feed or compressed search shards.
export async function materialize(root: string, action?: Action) {
  const cache = join(root, '.cache/editorial');
  mkdirSync(cache, { recursive: true });
  const out = join(cache, 'public');
  const stage = mkdtempSync(join(cache, 'render-'));
  const next = join(stage, 'dist');
  const previous = join(stage, 'previous');
  const lock = join(cache, 'build.lock');
  let locked = false;
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' });
    locked = true;
    const log = history(root);
    const append = action ? issue(log.at(-1), action) : undefined;
    const nextLog = append ? [...log, append] : log;
    const dataset = replayDataset(nextLog);
    const result = dataset.edition;
    const profiles = profileCopy(root);
    const {paths,issues} = render(root, stage, result, profiles);
    publicFiles(next, result, paths, nextLog,issues);
    const api = join(next, 'api/v1');
    writeDataset(api, dataset, nextLog, siteAddress().base, read(join(api, 'archive.json')), profiles,issues);
    await indexPages(next, paths, result.last?.sequence??0);
    if (history(root).at(-1)?.id !== log.at(-1)?.id)
      throw new Error('History changed during the build. Retry.');
    const dir = join(root, 'editorial/history');
    if (action?.kind === 'publish') {
      const fresh = candidates(
        root,
        replay(log),
        action.batches.map((b) => b.snapshot.name),
        action.reason,
      );
      if (digest(action) !== digest(fresh)) throw new Error('Review or draft changed during build');
    }
    if (append) mkdirSync(dir, { recursive: true });
    if (existsSync(out)) await move(out, previous);
    let installed = false;
    try {
      await move(next, out);
      installed = true;
      if (append) writeFileSync(join(dir, historyFile(append.sequence)), json(append), { flag: 'wx' });
    } catch (error) {
      if (installed) await move(out, next);
      if (existsSync(previous)) await move(previous, out);
      throw error;
    }
    if (existsSync(previous)) rmSync(previous, { recursive: true, force: true, maxRetries: 3 });
    return {
      revision: result.last?.sequence ?? 0,
      pages: paths.length,
      batches: [...result.active.keys()],
      out,
    };
  } finally {
    if (locked) rmSync(lock, { force: true });
    // If rolling back also failed, leave the previous build recoverable.
    if (!existsSync(previous)) rmSync(stage, { recursive: true, force: true, maxRetries: 3 });
  }
}
