import { execFileSync } from 'node:child_process';
import { digest, prepare, read } from '../editorial/batch';
import { history, latestReview, replay } from '../editorial/history';
import { editorialContext } from './work-order';
import { proposal, proposedFiles, type Files } from './stage';
import { sourceKey } from '../migration/parse';

const repo = 'retroSoC/material';
const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8_000_000 }).trimEnd();
const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 2_000_000 }).trim();
const title = (batch: string) => 'content: review ' + batch + ' four-language release';
export const branchFor = (batch: string) => 'dev/intake-' + batch;

export function verifyScope(changed: string[], expected: Files, contents: (path: string) => string) {
  const paths = Object.keys(expected).sort();
  if (!paths.length || digest([...changed].sort()) !== digest(paths)) throw Error('Unexpected PR paths');
  for (const path of paths)
    if (contents(path).replaceAll('\r', '') !== expected[path]) throw Error('Unexpected change: ' + path);
}

type Pull = { number: number; state: string; headRefOid: string; baseRefName: string; url: string };
export function pickExisting(list: Pull[], head: string) {
  if (!list.length) return;
  if (
    list.length !== 1 ||
    list[0].state !== 'OPEN' ||
    list[0].baseRefName !== 'main' ||
    list[0].headRefOid !== head
  )
    throw Error('Review existing PR before retrying');
  return list[0].url;
}

export function ensureBranch(batch: string) {
  const branch = branchFor(batch);
  if (git('branch', '--show-current') !== branch || git('status', '--porcelain'))
    throw Error('Need clean ' + branch);
  return branch;
}

export function verifyAppend(
  changes: string[],
  baseTip: { sequence: number; id: string },
  next: { sequence: number; previous: string | null } | undefined,
  batch: string,
) {
  const expected = new Map(
    ['data/sources.yaml', 'data/events.yaml', 'data/news.yaml', 'editorial/batches.yaml'].map((name) => [
      name,
      'M',
    ]),
  );
  if (next) {
    if (next.sequence !== baseTip.sequence + 1 || next.previous !== baseTip.id)
      throw Error('History must extend the base edition');
    expected.set('editorial/history/' + String(next.sequence).padStart(6, '0') + '.json', 'A');
    expected.set('editorial/reviews/' + batch + '.json', 'A');
  }
  for (const change of changes) {
    const [kind, file, ...rest] = change.split('\t');
    if (rest.length || expected.get(file) !== kind) throw Error('Unexpected operation: ' + change);
    expected.delete(file);
  }
  if (expected.size) throw Error('Incomplete change set');
}

export function checkHandoff(dir: string, batch: string, head: string) {
  const branch = ensureBranch(batch);
  if (!/^[a-f0-9]{40}$/.test(head) || git('rev-parse', 'HEAD') !== head) throw Error('Head changed');
  const base = git('rev-parse', 'origin/main');
  if (git('rev-list', '--parents', '-n', '1', head) !== head + ' ' + base)
    throw Error('Use one content commit on the current main');
  const log = history('.');
  const last = log.at(-1)!;
  const signed = last.action.kind === 'publish' && last.action.batches.some((b) => b.snapshot.name === batch);
  const historyPaths = git('ls-tree', '-r', '--name-only', base, '--', 'editorial/history').split('\n');
  const baseTip = JSON.parse(git('show', base + ':' + historyPaths.at(-1)));
  const previous = signed ? log.slice(0, -1) : log;
  if (previous.length !== historyPaths.length || previous.at(-1)?.id !== baseTip.id)
    throw Error('Review base changed');
  verifyAppend(
    git('diff', '--name-status', '--no-renames', base, head).split('\n'),
    baseTip,
    signed ? last : undefined,
    batch,
  );
  const context = editorialContext(dir, previous);
  const plan = proposal(dir, batch, context);
  if (plan.localOnly) throw Error('Local pilot only');
  const files = proposedFiles(plan, (p) => git('show', base + ':' + p));
  if (signed) {
    const state = replay(log),
      approved = state.active.get(batch);
    if (
      !approved ||
      last.action.kind !== 'publish' ||
      last.action.batches.length !== 1 ||
      digest(approved.snapshot) !== digest(prepare('.', plan.selection)) ||
      digest(latestReview('.', batch)) !== digest(approved.review)
    )
      throw Error('Missing matching approval');
    const receipt = 'editorial/reviews/' + batch + '.json';
    const record = 'editorial/history/' + String(last.sequence).padStart(6, '0') + '.json';
    files[receipt] = JSON.stringify(approved.review, null, 2) + '\n';
    files[record] = JSON.stringify(last, null, 2) + '\n';
  }
  const changed = git('diff', '--name-only', '--no-renames', base, head).split('\n');
  for (const path of changed) {
    if (!Object.hasOwn(files, path) || !git('ls-tree', head, '--', path).startsWith('100644 blob '))
      throw Error('Unexpected path or file mode');
  }
  verifyScope(changed, files, read);
  verifyScope(changed, files, (path) => git('show', head + ':' + path) + '\n');
  const summary = [
    '## Trilingual candidate ' + batch,
    'Source · ' + sourceKey(plan.source.url),
    'Source date · ' + plan.source.published,
    'Event · ' + plan.event.id + ' · ' + plan.event.on,
    'Subject · ' + plan.event.entity,
    'Review baseline · ' + context.baseline[0],
    'Related batches sharing the unchanged entity · ' + plan.related.join(', '),
    signed ? 'Reviewed snapshot · ' + last.id : 'Draft only. No publication decision.',
    'Revision · ' + head,
    '## Verification',
    'Recheck all four languages and evidence. The branch scope was compared with the local proposal. Verify the current GitHub preview and protected review before merging.',
    '## Recovery',
    'Withdraw the affected source or issue a new signed correction. Rebuild and verify all four language routes.',
  ].join('\n\n');
  return { branch, head, base, batch, signed, summary, paths: changed };
}

// Deliberate operator action only. No merge, approval or automatic push on collection.
export function submitDraft(packet: ReturnType<typeof checkHandoff>) {
  const { branch, head, base, batch, summary } = packet;
  if (ensureBranch(batch) !== branch || git('rev-parse', 'HEAD') !== head) throw Error('Stale handoff');
  const remote = git('remote', 'get-url', '--push', '--all', 'origin');
  if (!['git@github.com:retroSoC/material.git', 'https://github.com/retroSoC/material.git'].includes(remote))
    throw Error('Unexpected push remote');
  const previous = JSON.parse(
    gh(
      'pr',
      'list',
      '--repo',
      repo,
      '--head',
      branch,
      '--state',
      'all',
      '--json',
      'number,state,baseRefName,headRefOid,url',
    ),
  ) as Pull[];
  const existing = pickExisting(previous, head);
  if (existing) return existing;
  if (gh('api', 'repos/' + repo + '/commits/main', '--jq', '.sha') !== base) throw Error('Remote main moved');
  const tip = git('ls-remote', '--heads', 'origin', 'refs/heads/' + branch);
  if (tip && !tip.startsWith(head + '\t')) throw Error('Remote branch changed');
  git('push', 'origin', head + ':refs/heads/' + branch);
  git('branch', '--set-upstream-to=origin/' + branch, branch);
  if (!git('ls-remote', '--heads', 'origin', 'refs/heads/' + branch).startsWith(head + '\t'))
    throw Error('Unverified push');
  return gh(
    'pr',
    'create',
    '--repo',
    repo,
    '--draft',
    '--base',
    'main',
    '--head',
    branch,
    '--title',
    title(batch),
    '--body',
    summary,
  );
}
