import { describe, expect, it, vi } from 'vitest';
import { observeHandoff, requireLocalContext } from '../tools/workflow/handoff-evidence';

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
