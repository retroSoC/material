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
import { createIndex, close } from 'pagefind';
import { languages } from '../../schemas/archive';
import { digest, groups, interfaceRevision, read } from './batch';
import { candidates } from './review';
import { history, historyFile, issue, replay, type Action, type Edition } from './history';

function write(file: string, contents: string) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function publicFiles(out: string, edition: Edition, paths: string[]) {
  const { data, wiki, last } = edition;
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
  const site = origin.origin + base + '/';
  const revision = last?.sequence ?? 0;
  // Never expose review decisions, superseded snapshots, notes or local paths.
  write(
    join(out, 'manifest.json'),
    json({
      revision,
      languages,
      records: groups.flatMap((group) => data[group].map((row) => row.id)),
      pages: paths.map((path) => base + '/' + path),
    }),
  );
  write(join(out, 'api/v1/archive.json'), json({ revision, ...data, wiki }));
  write(
    join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => '<url><loc>' + xml(site + path) + '</loc></url>').join('\n')}
</urlset>\n`,
  );
  const dates = new Map(data.sources.map((s) => [s.id, s.published]));
  const news = [...data.news].sort((a, b) =>
    (dates.get(b.source) ?? '').localeCompare(dates.get(a.source) ?? ''),
  );
  for (const lang of languages) {
    const home = site + lang + '/';
    const items = news.map((item) => {
      const link = xml(home + 'news/' + item.id + '/');
      return `<item><title>${xml(item.title[lang])}</title><link>${link}</link><guid>${link}</guid><description>${xml(item.summary[lang])}</description></item>`;
    });
    write(
      join(out, lang, 'feed.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Open Silicon</title><language>${lang}</language>
<link>${xml(home)}</link><description>${lang === 'zh' ? '开源芯片新闻' : 'Open silicon news'}</description>
${items.join('\n')}
</channel></rss>\n`,
    );
  }
}

// Build from an allowlisted source tree. Astro and Vite can never glob the
// draft Markdown, YAML, migration input or editorial forms during this build.
function render(root: string, stage: string, edition: Edition) {
  if (!edition.active.size) return [];
  if (![...edition.active.values()].some((b) => b.snapshot.ui === interfaceRevision(root))) {
    throw new Error('Interface copy has changed since review. Review the interface with a current batch.');
  }
  for (const part of ['site/src', 'site/public/licenses']) {
    cpSync(join(root, part), join(stage, part), { recursive: true });
  }
  for (const file of [
    'astro.config.mjs',
    'tsconfig.json',
    'tools/archive.ts',
    'schemas/archive.ts',
    'site/public/mark.svg',
  ]) {
    mkdirSync(dirname(join(stage, file)), { recursive: true });
    copyFileSync(join(root, file), join(stage, file));
  }
  write(join(stage, 'site/src/lib/edition.ts'), 'export const published = true;\n');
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
    ...edition.data.entities.map((r) => 'wiki/' + r.id + '/'),
    ...edition.data.events.map((r) => 'events/' + r.id + '/'),
    ...edition.data.news.map((r) => 'news/' + r.id + '/'),
  ];
  const expected = languages.flatMap((lang) => routes.map((r) => lang + '/' + r)).sort();
  if (JSON.stringify(paths) !== JSON.stringify(expected))
    throw new Error('Unexpected or missing bilingual HTML pages');
  return paths;
}

async function indexPages(out: string, paths: string[]) {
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
    const result = replay(append ? [...log, append] : log);
    const paths = render(root, stage, result);
    publicFiles(next, result, paths);
    await indexPages(next, paths);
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
