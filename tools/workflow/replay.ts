import { languages } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';
import { lockFingerprint } from './lock-fingerprint';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';

const usage = `pnpm exec tsx tools/workflow/replay.ts [--verify <trusted.json> | --compare-output <trusted.json>]

Run from a clean checkout after pnpm install --frozen-lockfile.
Rebuild the local preview and write its manifest to stdout. Save it outside Git.
--verify requires the same commit, environment and output.
--compare-output checks only the site base and output, e.g. after a revert.
Use - to read the trusted manifest from stdin. Neither mode runs browser tests.`;

const sha = z.string().regex(/^[0-9a-f]{40}$/);
const digest = z.string().regex(/^[0-9a-f]{64}$/);
const version = z.string().regex(/^\d+\.\d+\.\d+$/);
const count = z.int().positive();
const manifest = z.strictObject({
  format: z.literal(1),
  commit: sha,
  clean: z.literal(true),
  node: version,
  pnpm: version,
  lockSha256: digest,
  skillsTree: sha,
  siteBase: z.string().regex(/^\/(?:[a-zA-Z0-9_-]+\/)*$/),
  browser: z.strictObject({
    playwright: version,
    channel: z.string().regex(/^(chromium|chrome|msedge)(-beta|-dev|-canary)?$/),
    tests: z.literal('not-run'),
  }),
  dist: z.strictObject({
    files: count, zh: count, 'zh-tw': count, en: count, ja: count, pathsSha256: digest, sha256: digest,
  }),
});

class ReplayError extends Error {}
const hash = (input: string | Buffer) => createHash('sha256').update(input).digest('hex');

// Hash relative paths together with their exact bytes, independent of the
// checkout path, filesystem ordering, timestamps and local path separators.
export function summarizePreview(files: Map<string, Buffer>, base: string) {
  const names = [...files.keys()].sort();
  const pages = { zh: 0, 'zh-tw': 0, en: 0, ja: 0 };
  const bad = () => new ReplayError('Missing or invalid four-language preview for SITE_BASE.');
  for (const path of ['index.html', '404.html', ...languages.flatMap(lang =>
    [lang + '/index.html', lang + '/search.json'])]) {
    if (!files.has(path)) throw bad();
  }
  const partKey = z.string().regex(/^[a-f0-9]{24}$/);
  const slug = z.string().regex(/^[a-z][a-z0-9-]*$/);
  const descriptor = z.strictObject({
    id: slug, key: partKey, event: slug, year: z.string().regex(/^\d{4}$/), url: z.string(),
  });
  const requiredParts = new Map<string, Map<string, z.infer<typeof descriptor>>>();
  const filesByPart = new Set<string>();
  const entries = names.map(path => {
    const bytes = files.get(path)!;
    if (!bytes.length) throw bad();
    if (path.endsWith('.html')) {
      const html = bytes.toString('utf8');
      if (!html.includes('<meta name="robots" content="noindex,nofollow"')) throw bad();
      const links = (html.match(/<a\s[^>]*>/g) ?? []).filter(link => /\shreflang="/.test(link));
      const entry = path === 'index.html' || path === '404.html';
      const locale = languages.find(code => path.startsWith(code + '/'));
      if (!entry) {
        if (!locale || !/^(?:[\w-]+\/)+index\.html$/.test(path) ||
            !html.includes('<html lang="' + languageTags[locale] + '"')) throw bad();
        pages[locale]++;
      }
      const peers = languages.filter(lang => lang !== locale);
      if (links.length !== peers.length) throw bad();
      for (const peer of peers) {
        const target = peer + (locale ? path.slice(locale.length) : '/index.html');
        if (!files.has(target) || !links.some(link =>
          link.includes(' hreflang="' + languageTags[peer] + '"') &&
          link.includes(' href="' + base + target.slice(0, -'index.html'.length) + '"'))) throw bad();
      }
    } else if (languages.some(lang => path === lang + '/search.json')) {
      const prefix = base + path.slice(0, -'search.json'.length);
      const rows = z.array(z.strictObject({
        name: z.string(), kind: z.string(), info: z.string(), url: z.string(),
        terms: z.string(), aliases: z.array(z.string()), program: descriptor.optional(),
      })).safeParse(JSON.parse(bytes.toString('utf8')));
      if (!rows.success || !rows.data.length || rows.data.some(item => !item.url.startsWith(prefix) ||
        !files.has(item.url.slice(base.length) + 'index.html'))) throw bad();
      for (const {program, url} of rows.data) {
        if (!program) {
          if (url.startsWith(prefix+'details/')) throw bad();
          continue;
        }
        if (url!==prefix+'details/'+program.id+'/' || program.url!==prefix+'program-index/'+program.key+'.json') throw bad();
        const target=program.url.slice(base.length);
        const ids=requiredParts.get(target) ?? new Map();
        if (ids.has(program.id)) throw bad();
        ids.set(program.id,program);
        requiredParts.set(target,ids);
      }
    } else if (/^(?:zh|zh-tw|en|ja)\/program-index\/[a-f0-9]{24}\.json$/.test(path)) {
      filesByPart.add(path);
    } else if (!/^(mark\.svg|illustrations\/[\w-]+\.svg|licenses\/[\w-]+\.txt|_astro\/[\w.-]+\.(js|css|woff2?|webp))$/.test(path)) {
      throw new ReplayError('Unexpected file in preview output.');
    }
    return [path, hash(bytes)];
  });
  const text=z.string(), list=z.array(text);
  const partSchema=z.strictObject({key:partKey,rows:z.array(z.strictObject({
    id:slug,event:slug,title:text,kind:text,on:text,time:text,caption:text,
    fields:z.strictObject({title:text,person:text,edition:text,org:text,project:text,technical:text,summary:text,resource:text}),
    facets:z.strictObject({edition:list,year:list,person:list,org:list,project:list,resource:list}),
  })).min(1).max(48)});
  if (requiredParts.size!==filesByPart.size) throw bad();
  for (const [path,ids] of requiredParts) {
    if (!filesByPart.has(path)) throw bad();
    const raw=JSON.parse(files.get(path)!.toString('utf8'));
    const parsed=partSchema.safeParse(raw);
    if (!parsed.success || raw.key!==hash(JSON.stringify([path.split('/')[0],0,raw.rows])).slice(0,24)) throw bad();
    for (const row of parsed.data.rows) {
      const ref=ids.get(row.id);
      if (!ref || ref.key!==parsed.data.key || ref.event!==row.event || ref.year!==row.on.slice(0,4)) throw bad();
      ids.delete(row.id);
    }
    if (ids.size) throw bad();
  }
  return { files: names.length, ...pages, pathsSha256: hash(JSON.stringify(names)), sha256: hash(JSON.stringify(entries)) };
}

function readPreview() {
  const files = new Map<string, Buffer>();
  function visit(directory: string) {
    for (const entry of readdirSync(join('dist', directory), { withFileTypes: true })) {
      const path = directory + entry.name;
      if (entry.isDirectory()) visit(path + '/');
      else if (entry.isFile()) files.set(path, readFileSync(join('dist', path)));
      else throw new ReplayError('Unexpected link or special file in preview output.');
    }
  }
  visit('');
  return files;
}

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' }).trim();
}

function cleanCommit() {
  if (git('rev-parse', '--show-prefix') || git('status', '--porcelain', '--untracked-files=normal')) {
    throw new ReplayError('Run at the repository root with a clean index and worktree.');
  }
  return git('rev-parse', '--verify', 'HEAD');
}

function rebuild() {
  const commit = cleanCommit();
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const node = process.versions.node;
  const pnpm = /^pnpm\/(\S+) /.exec(process.env.npm_config_user_agent ?? '')?.[1];
  const runner = process.env.npm_execpath;
  if (!runner || !pnpm || pkg.packageManager !== 'pnpm@' + pnpm ||
      node !== readFileSync('.node-version', 'utf8').trim() || node !== pkg.engines.node) {
    throw new ReplayError('Use the pinned Node and pnpm versions via pnpm exec.');
  }
  const siteBase = (process.env.SITE_BASE || '/').replace(/\/$/, '') + '/';
  const browser = {
    playwright: JSON.parse(readFileSync('node_modules/@playwright/test/package.json', 'utf8')).version,
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
    tests: 'not-run',
  };
  manifest.shape.siteBase.parse(siteBase);
  manifest.shape.browser.parse(browser);
  if (lstatSync('dist', { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new ReplayError('Refusing to build into a linked dist directory.');
  }
  // Use the calling pnpm binary or JS entry point. Never run a shell or
  // forward raw build logs, which can include checkout paths and intake data.
  const script = /\.[cm]?js$/i.test(runner);
  try {
    execFileSync(script ? process.execPath : runner, [...(script ? [runner] : []), 'build'], { stdio: 'ignore' });
  } catch {
    throw new ReplayError('Preview build failed. Run pnpm build locally for diagnostics.');
  }
  const dist = summarizePreview(readPreview(), siteBase);
  if (cleanCommit() !== commit) throw new ReplayError('Revision changed during build.');
  return manifest.parse({
    format: 1, commit, clean: true, node, pnpm, siteBase, browser, dist,
    lockSha256: lockFingerprint(readFileSync('pnpm-lock.yaml')),
    skillsTree: git('rev-parse', 'HEAD:.agents/skills'),
  });
}

export function verifyPreview(actual: unknown, trusted: unknown, mode: '--verify' | '--compare-output') {
  const current = manifest.parse(actual);
  const previous = manifest.parse(trusted);
  if (current.siteBase !== previous.siteBase || !isDeepStrictEqual(current.dist, previous.dist)) {
    throw new ReplayError('Preview output or site base differs from the trusted manifest.');
  }
  if (mode === '--verify' && !isDeepStrictEqual(current, previous)) {
    throw new ReplayError('Revision or environment differs from the trusted manifest.');
  }
}

function run(args: string[]) {
  const [mode, path] = args;
  if (mode === '--help' && args.length === 1) return usage;
  if (!args.length) return JSON.stringify(rebuild(), null, 2);
  if (args.length !== 2 || (mode !== '--verify' && mode !== '--compare-output')) throw new ReplayError(usage);
  const trusted = manifest.parse(JSON.parse(readFileSync(path === '-' ? 0 : path, 'utf8')));
  const current = rebuild();
  verifyPreview(current, trusted, mode);
  return mode === '--verify'
    ? 'Same revision, environment and preview output. Browser tests were not run.'
    : 'Matching preview output only. Revision and environment may differ. Browser tests were not run.';
}

if (import.meta.main) {
  try {
    console.log(run(process.argv.slice(2)));
  } catch (error) {
    console.error(error instanceof ReplayError ? error.message :
      'Cannot replay preview. Check the trusted manifest, environment and frozen installation.');
    process.exitCode = 1;
  }
}
