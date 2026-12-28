import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse, parseAllDocuments } from 'yaml';
import { parseStats, reviewPlan } from '../tools/workflow/changes';
import { goal, identifier, record, summarize } from '../tools/workflow/metrics';

const read = (path: string) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const pkg = JSON.parse(read('package.json'));

describe('workflow inputs', () => {
  it('uses the same pinned runtime and package manager in a clean checkout', () => {
    const node = read('.node-version').trim();
    expect(pkg.engines.node).toBe(node);
    expect(process.versions.node).toBe(node);
    const [tools] = parseAllDocuments(read('pnpm-lock.yaml'));
    expect(tools.errors).toEqual([]);
    const pinned = tools.toJS().importers['.'].packageManagerDependencies.pnpm;
    expect(pkg.packageManager).toBe('pnpm@' + pinned.version);
    expect(pinned.specifier).toBe(pinned.version);
  });

  it('keeps the required preview read-only, pinned and connected to full checks', () => {
    const workflow = parse(read('.github/workflows/check.yml'));
    expect(workflow.on).toHaveProperty('pull_request', null);
    expect(workflow.on.push.branches).toContain('main');
    expect(workflow.permissions).toEqual({ contents: 'read' });
    const preview = workflow.jobs.preview;
    expect(preview.if).toBeUndefined();
    expect(preview.permissions).toBeUndefined();
    const steps = preview.steps as { uses?: string; run?: string; if?: string }[];
    const required = steps.filter(s => !s.if).map(s => s.run);
    expect(required).toContain('pnpm install --frozen-lockfile');
    expect(required).toContain('pnpm check');
    for (const step of steps) if (step.uses) expect(step.uses).toMatch(/@[0-9a-f]{40}$/);
  });

  it('runs all local and hosted gates, with only the two independent browser suites overlapping', () => {
    const { jobs } = parse(read('.github/workflows/check.yml'));
    expect(Object.keys(jobs)).toEqual(['preview']);
    const steps = jobs.preview.steps;
    const full = steps.find((s: { name: string }) => s.name === 'Run full preview checks');
    expect(full.run).toBe('pnpm check');
    expect(full.if).toBeUndefined();
    expect(full['continue-on-error']).toBeUndefined();
    expect(jobs.preview['continue-on-error']).toBeUndefined();

    const chain = pkg.scripts.check.split(' && ');
    expect(chain.slice(0, -1)).toEqual(['pnpm typecheck', 'pnpm test:unit', 'pnpm build']);
    expect(pkg.scripts.build).toContain('pnpm validate && astro build');
    const match = /^pnpm run --no-bail --workspace-concurrency=2 "\/(.+)\/"$/.exec(chain.at(-1));
    expect(match).not.toBeNull();
    // A script rename or a literal name shadowing the selector must fail before publication.
    const selector = new RegExp(match![1]);
    expect(pkg.scripts[selector.toString()]).toBeUndefined();
    expect(Object.keys(pkg.scripts).filter(name => selector.test(name)).sort()).toEqual(['release:verify', 'test:e2e']);
    expect(pkg.scripts['test:e2e']).toBe('playwright test');
    expect(pkg.scripts['release:verify']).toBe('tsx tools/release/verify.ts');
  });

  it('resolves workflow commands and local links in contributor entry points', () => {
    const skills = ['material-verify-changes', 'material-deliver-pr'];
    const paths = ['AGENTS.md', 'README.md', 'CONTRIBUTING.md'];
    for (const skill of skills) {
      const path = '.agents/skills/' + skill + '/SKILL.md';
      const front = read(path).match(/^---\n([\s\S]*?)\n---\n/);
      expect(front, path).toBeTruthy();
      const meta = parse(front![1]);
      expect(meta.name).toBe(skill);
      expect(meta.description.trim().length).toBeGreaterThan(0);
      paths.push(path);
    }
    for (const path of paths) {
      const body = read(path);
      for (const [, command] of body.matchAll(/(?:^|`)pnpm ([a-z][a-z:\d-]*)/gm)) {
        expect(['install', 'exec', ...Object.keys(pkg.scripts)], path).toContain(command);
      }
      for (const [, link] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(?:[a-z]+:|#|\/)/i.test(link)) continue;
        expect(existsSync(resolve(dirname(path), link.split('#')[0])), path + ' links to ' + link).toBe(true);
      }
    }
  });
});

describe('review scope', () => {
  const plan = (...paths: string[]) => reviewPlan(paths.map(path => ({ path, added: 1, deleted: 0 })));

  it('separates generated output and preserves unusual Git names and binary counts', () => {
    const stats = parseStats('2\t1\ttools/migration/a.ts\0' +
      '4\t0\tdata/library/a.jsonl\0-\t-\tdocs/a\tb\nc.png\0' +
      '1\t1\tdocs/migration-report.md\0');
    expect(stats[2].path).toBe('docs/a\tb\nc.png');
    const { totals, steps } = reviewPlan(stats);
    expect(totals.get('migration output')).toEqual({ files: 2, added: 5, deleted: 1, unknown: 0 });
    expect(totals.get('other source and tests')?.unknown).toBe(1);
    expect(steps.join(' ')).toContain('pnpm migrate');
    expect(() => parseStats('truncated')).toThrow();
  });

  it('does not infer authority to regenerate from a generated diff or an unrelated edit', () => {
    const generated = plan('schemas/archive.schema.json', 'data/library/detail.jsonl');
    expect(generated.steps.join(' ')).toContain('pnpm validate');
    expect(generated.steps.join(' ')).not.toMatch(/pnpm (migrate|schema)/);
    expect(plan('docs/migration.md').steps.join(' ')).not.toContain('pnpm migrate');
    expect(plan('schemas/archive.ts').steps.join(' ')).toContain('pnpm schema');
    expect(plan().steps).toEqual([]);
  });

  it('surfaces protected paths, review controls and bilingual layout work together', () => {
    const { steps } = plan('site/src/styles/global.css', '.github/workflows/check.yml', '.env.local');
    expect(steps[0]).toContain('Stop');
    expect(steps.join(' ')).toMatch(/trusted base.*zh and en.*desktop and mobile.*pnpm check/);
    for (const path of ['info.md', 'LICENSE', 'dist/index.html', '.cache/workflow/a.json', 'data/library/.env']) {
      expect(plan(path).totals.has('protected or local')).toBe(true);
    }
    expect(plan('.node-version', 'tools/workflow/cli.ts').totals.get('automation and dependencies')?.files).toBe(2);
  });
});

describe('local pilot observations', () => {
  const sha = 'a'.repeat(40);
  const start = (id: string) => goal.parse({
    id, kind: 'maintenance', target: 'merge', events: [], started: new Date().toISOString(),
  });

  it('retains incomplete goals and counts individual authorizations as interventions', () => {
    const items = Array.from({ length: 10 }, (_, i) => start('g' + i));
    for (const item of items.slice(0, 8)) {
      record(item, 'pr', sha, '1', '10');
      record(item, 'merge', 'c'.repeat(40), '1', '11');
    }
    record(items[0], 'retry');
    record(items[6], 'manual-merge');
    record(items[7], 'approval');
    record(items[8], 'timeout');
    record(items[9], 'cancelled');
    expect(summarize(items)).toMatchObject({
      total: 10, verified: 8, unattended: 6, interventions: 2, unattendedRate: 0.6,
    });
    expect(() => summarize([...items, items[0]])).toThrow(/Duplicate/);
    expect(summarize([]).unattendedRate).toBeNull();
    expect(summarize([items[0], { ...items[1], target: 'pr' }]).unattendedRate).toBeNull();
  });

  it('rejects missing or stale evidence and reverses credit on rollback', () => {
    const item = start('trial');
    expect(() => record(item, 'merge', sha, '1', '11')).toThrow();
    expect(() => record(item, 'pr', 'short', '1', '10')).toThrow();
    expect(() => record(item, 'pr', sha)).toThrow();
    record(item, 'pr', sha, '1', '10');
    expect(summarize([item]).verified).toBe(0);
    expect(() => record(item, 'merge', sha, '2', '11')).toThrow();
    expect(() => record(item, 'merge', sha, '1', '10')).toThrow();
    record(item, 'merge', 'c'.repeat(40), '1', '11');
    record(item, 'pr', 'b'.repeat(40), '1', '12');
    expect(summarize([item]).verified).toBe(0);
    record(item, 'merge', 'd'.repeat(40), '1', '13');
    record(item, 'blocked');
    expect(summarize([item]).rows[0].status).toBe('blocked');
    record(item, 'pr', sha, '1', '14');
    expect(summarize([item]).rows[0].status).toBe('pending');
    record(item, 'merge', 'e'.repeat(40), '1', '15');
    expect(summarize([item]).rows[0].status).toBe('verified');
    record(item, 'reverted');
    expect(summarize([item]).unattended).toBe(0);
    expect(() => identifier.parse('../outside')).toThrow();
  });

  it('cannot rebind a run to another commit, phase or superseded result', () => {
    const item = start('binding');
    const next = 'b'.repeat(40);
    record(item, 'pr', sha, '2', '10');
    record(item, 'merge', next, '2', '11');
    record(item, 'pr', sha, '2', '10');
    expect(summarize([item]).verified).toBe(1);
    expect(() => record(item, 'pr', next, '2', '10')).toThrow();
    expect(() => record(item, 'pr', next, '2', '11')).toThrow();
    expect(() => record(item, 'merge', sha, '2', '11')).toThrow();
    expect(() => goal.parse({ ...item, pr: undefined })).toThrow();
    expect(() => goal.parse({ ...item, merge: { ...item.merge, pr: '3' } })).toThrow();
    expect(() => goal.parse({ ...item, merge: { ...item.merge, run: '10' } })).toThrow();
    record(item, 'blocked');
    expect(() => record(item, 'pr', sha, '2', '10')).toThrow();
    expect(summarize([item]).verified).toBe(0);
  });
});
