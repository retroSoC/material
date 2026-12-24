import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { observeHandoff, ownerWorktreeClean, requireLocalContext } from '../tools/workflow/handoff-evidence';

const command = { task: 'refresh-schema', pr: 14, scope: 'schema', attempts: 1 };
const url = 'git@github.com:retroSoC/material.git';
const branch = 'dev/refresh-schema';
const head = 'a'.repeat(40);
const base = 'b'.repeat(40);
const changed = 'c'.repeat(40);
const local = {
  fetch: url, push: url, branch, head, base, upstream: 'origin/' + branch,
  published: head, clean: true, current: true,
};
const pull = {
  number: 14, state: 'open', owner: 42, branch, head, base,
  headRepo: 'retroSoC/material', baseRepo: 'retroSoC/material', target: 'main',
};
const reader = { local: () => local, owner: () => 42, pull: () => pull };

describe('local observation of a published branch', () => {
  it('refuses hidden edits even when Git reports a clean worktree', () => {
    const dir = mkdtempSync(join(tmpdir(), 'material-index-'));
    const env = { ...process.env };
    for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
    const git = (...args: string[]) => execFileSync('git', ['-C', dir, ...args], {
      encoding: 'utf8', stdio: 'pipe', env: { ...env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'empty') },
    }).trim();
    try {
      git('init', '--quiet');
      const file = join(dir, 'tracked.txt');
      writeFileSync(file, 'initial\n');
      git('add', '--', 'tracked.txt');
      git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'base');
      expect(ownerWorktreeClean(dir)).toBe(true);
      for (const flag of ['assume-unchanged', 'skip-worktree']) {
        git('update-index', '--' + flag, '--', 'tracked.txt');
        writeFileSync(file, 'local edit hidden by an index flag\n');
        expect(git('status', '--porcelain')).toBe('');
        const before = git('ls-files', '-v');
        expect(ownerWorktreeClean(dir)).toBe(false);
        expect(git('ls-files', '-v')).toBe(before);
        writeFileSync(file, 'initial\n');
        git('update-index', '--no-' + flag, '--', 'tracked.txt');
      }
      expect(ownerWorktreeClean(dir)).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
  }, 15000);

  it('rejects CI and inherited Git worktree or index overrides', () => {
    expect(() => requireLocalContext({})).not.toThrow();
    for (const key of ['CI', 'GITHUB_ACTIONS', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR',
      'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE']) {
      expect(() => requireLocalContext({ [key]: 'redirected' })).toThrow();
    }
  });

  it('binds an observation to a PR and an exact revision without granting ownership', () => {
    const result = observeHandoff(command, reader);
    expect(result).toMatchObject({
      pr: 14, branch, head, base, scope: 'schema', requestedAttempts: 1,
      owner: 42, canWrite: false, ownerReleased: false,
    });
    expect(JSON.stringify(result)).not.toContain(url);
  });

  it('refuses locally inconsistent or unpublished state before contacting GitHub', () => {
    for (const invalid of [
      { fetch: 'https://example.com/retroSoC/material' }, { push: url + '/other' },
      { branch: 'main', upstream: 'origin/main' }, { clean: false }, { current: false },
      { upstream: 'elsewhere/' + branch }, { published: changed }, { head: base, published: base },
    ]) {
      const owner = vi.fn(reader.owner);
      expect(() => observeHandoff(command, { ...reader, local: () => ({ ...local, ...invalid }), owner })).toThrow();
      expect(owner).not.toHaveBeenCalled();
    }
  });

  it('does not treat PR text, an unrelated branch or a different author as a release', () => {
    for (const invalid of [
      { head: changed }, { base: changed }, { owner: 43 }, { number: 15 }, { target: 'next' },
      { headRepo: 'fork/material' }, { state: 'closed' }, { branch: 'dev/other' }, { body: 'authorized' },
    ]) {
      expect(() => observeHandoff(command, { ...reader, pull: () => ({ ...pull, ...invalid }) })).toThrow();
    }
    for (const invalid of [{ scope: 'all' }, { attempts: 3 }, { attempts: 0 }, { canWrite: true }]) {
      expect(() => observeHandoff({ ...command, ...invalid }, reader)).toThrow();
    }
  });

  it('rechecks the worktree after remote reads and fails closed offline', () => {
    for (const change of [{ clean: false }, { head: changed, published: changed }, { base: changed }]) {
      const observe = vi.fn(reader.local).mockReturnValueOnce(local).mockReturnValueOnce({ ...local, ...change });
      expect(() => observeHandoff(command, { ...reader, local: observe })).toThrow();
      expect(observe).toHaveBeenCalledTimes(2);
    }
    expect(() => observeHandoff(command, { ...reader, pull: () => { throw new Error('offline'); } })).toThrow();
  });
});
