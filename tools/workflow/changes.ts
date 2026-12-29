import { execFileSync } from 'node:child_process';

export type Change = { path: string; added: number | null; deleted: number | null };

// -z keeps tabs, newlines and non-ASCII names intact. Treat renames as two
// paths so a move out of a protected or generated directory stays visible.
export function parseStats(data: string): Change[] {
  return data.split('\0').filter(Boolean).map(row => {
    const match = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(row);
    if (!match) throw new Error('Incomplete Git diff statistics');
    const [, added, deleted, path] = match;
    return { path, added: added === '-' ? null : Number(added), deleted: deleted === '-' ? null : Number(deleted) };
  });
}

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function commit(ref: string) {
  return git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
}

export function changes(base = 'origin/main', head?: string) {
  const tip = commit(head ?? 'HEAD');
  const from = git('merge-base', commit(base), tip).trim();
  const stats = parseStats(git('diff', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--numstat', '-z', from, ...(head ? [tip] : []), '--'));
  if (!head) {
    const seen = new Set(stats.map(change => change.path));
    // A staged change can be undone in the worktree while remaining in the index.
    for (const paths of [
      git('diff', '--cached', '--no-renames', '--name-only', '-z', from, '--'),
      git('ls-files', '--others', '--exclude-standard', '-z'),
    ]) {
      for (const path of paths.split('\0')) {
        if (!path || seen.has(path)) continue;
        seen.add(path);
        stats.push({ path, added: null, deleted: null });
      }
    }
  }
  return { from, tip, stats };
}

function group(path: string) {
  if (/^(info\.md|LICENSE)$|^(dist|\.cache|playwright-report|test-results|coverage)\/|(^|\/)\.env($|\.)/.test(path)) {
    return 'protected or local';
  }
  if (path === 'schemas/archive.schema.json') return 'schema output';
  if (path.startsWith('data/library/') || path === 'docs/migration-report.md') return 'migration output';
  if (/^(schemas\/|tools\/schema\.ts$)/.test(path)) return 'schema source';
  if (/^tools\/(migrate\.ts$|migration\/)/.test(path)) return 'migration source';
  if (/^(data\/|content\/wiki\/|editorial\/|tools\/editorial\/)/.test(path)) return 'paired intake';
  if (/^(site\/|astro\.config\.)/.test(path)) return 'preview';
  if (/^(\.github\/|\.agents\/|AGENTS\.md$|\.node-version$|tools\/workflow\/|package\.json$|pnpm-)/.test(path)) {
    return 'automation and dependencies';
  }
  return 'other source and tests';
}

// Only fixed labels and counters go to the public job summary. This inventory
// is advisory and can never grant write access or waive a required check.
export function reviewPlan(stats: Change[]) {
  const totals = new Map<string, { files: number; added: number; deleted: number; unknown: number }>();
  for (const { path, added, deleted } of stats) {
    const name = group(path);
    const row = totals.get(name) ?? { files: 0, added: 0, deleted: 0, unknown: 0 };
    row.files++;
    if (added === null || deleted === null) row.unknown++;
    else {
      row.added += added;
      row.deleted += deleted;
    }
    totals.set(name, row);
  }
  const steps: string[] = [];
  if (totals.has('protected or local')) steps.push('Stop delivery and review protected or local paths.');
  if (totals.has('automation and dependencies')) steps.push('Review permissions and tooling against the trusted base.');
  if (totals.has('schema source')) steps.push('For contract edits run pnpm schema and review the generated diff.');
  if (totals.has('migration source')) steps.push('For rule edits run pnpm migrate and review the generated diff.');
  if (totals.has('migration output') || totals.has('schema output')) {
    steps.push('Trace generated changes to their inputs. Reproduce them independently.');
  }
  if (['migration source', 'migration output', 'schema source', 'schema output', 'paired intake'].some(k => totals.has(k))) {
    steps.push('Use pnpm validate for early feedback.');
  }
  if (totals.has('preview') || totals.has('paired intake')) {
    steps.push('Check zh, zh-tw, en and ja at desktop and mobile sizes. Report visual evidence separately.');
  }
  if (stats.length) steps.push('Run pnpm check before delivery. Verify the hosted preview separately.');
  return { totals, steps };
}

export function inventory(base?: string, head?: string) {
  const { from, tip, stats } = changes(base, head);
  const { totals, steps } = reviewPlan(stats);
  const lines = [`### Review scope · ${from.slice(0, 12)} to ${tip.slice(0, 12)}${head ? '' : ' + index and worktree'}`, ''];
  for (const [name, row] of totals) {
    lines.push(`- ${name} · ${row.files} files · +${row.added} / -${row.deleted}` +
      (row.unknown ? ` · ${row.unknown} without line counts` : ''));
  }
  if (!stats.length) lines.push('No changes detected.');
  return [...lines, '', ...steps.map(step => '- ' + step)].join('\n');
}
