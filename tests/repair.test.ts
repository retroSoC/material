import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { failure, repair, type Attempt, type Scope } from '../tools/workflow/repair';
import { allowedOutput, localRepair, runStep } from '../tools/workflow/local-repair';

function trial(outcomes: Attempt['outcome'][], scope: Scope = 'both', retryTransient = false) {
  const evidence: Attempt[] = [];
  const guard = vi.fn(() => {});
  const run = () => {
    const outcome = outcomes.shift();
    if (!outcome) throw new Error('Unexpected extra command');
    return outcome;
  };
  const start = () => repair({ scope, retryTransient, guard, run, record: event => evidence.push(event) });
  return { start, guard, evidence, steps: () => evidence.map(e => e.step) };
}

describe('bounded local repair', async () => {
  it('runs the full suite even when there is no repair', async () => {
    const t = trial(['passed', 'passed', 'passed']);
    expect(await t.start()).toEqual([]);
    expect(t.steps()).toEqual(['install', 'validate', 'check']);
  });

  it('repairs the first failure, revalidates each time, then runs the complete suite', async () => {
    const t = trial(['passed', 'schema', 'passed', 'migration', 'passed', 'passed', 'passed']);
    expect(await t.start()).toEqual(['schema', 'migration']);
    expect(t.steps()).toEqual(['install', 'validate', 'schema', 'validate', 'migration', 'validate', 'check']);
  });

  it('never issues a third repair and never repeats an ineffective one', async () => {
    const exhausted = trial(['passed', 'schema', 'passed', 'migration', 'passed', 'schema']);
    await expect(exhausted.start()).rejects.toThrow(/budget exhausted/);
    expect(exhausted.steps().filter(step => step === 'schema' || step === 'migration')).toHaveLength(2);
    const unchanged = trial(['passed', 'migration', 'passed', 'migration']);
    await expect(unchanged.start()).rejects.toThrow(/same failure/);
    expect(unchanged.steps().filter(step => step === 'migration')).toHaveLength(1);
  });

  it('does not broaden explicit scope or accept a failed recheck', async () => {
    const outside = trial(['passed', 'migration'], 'schema');
    await expect(outside.start()).rejects.toThrow(/outside/);
    expect(outside.steps()).toEqual(['install', 'validate']);
    await expect(trial(['passed', 'schema', 'failed']).start()).rejects.toThrow(/generator failed/);
    await expect(trial(['passed', 'migration', 'passed', 'passed', 'failed']).start()).rejects.toThrow(/verification/);
  });

  it('allows one explicitly authorized transient retry across the entire revision', async () => {
    const denied = trial(['transient']);
    await expect(denied.start()).rejects.toThrow(/install/);
    expect(denied.steps()).toEqual(['install']);
    const once = trial(['transient', 'passed', 'passed', 'transient'], 'both', true);
    await expect(once.start()).rejects.toThrow(/verification/);
    expect(once.steps()).toEqual(['install', 'install', 'validate', 'check']);
    const recovered = trial(['passed', 'passed', 'transient', 'passed'], 'both', true);
    expect(await recovered.start()).toEqual([]);
    expect(recovered.steps().slice(-2)).toEqual(['check', 'check']);
    await expect(trial(['passed', 'schema', 'transient'], 'both', true).start()).rejects.toThrow(/generator/);
  });

  it('keeps evidence when a deadline expires or branch ownership changes', async () => {
    const late = trial(['passed', 'schema', 'timeout'], 'both', true);
    await expect(late.start()).rejects.toThrow(/timeout/);
    expect(late.evidence.at(-1)).toEqual({ step: 'schema', outcome: 'timeout' });
    const moved = trial(['passed', 'schema']);
    moved.guard.mockImplementation(() => {
      if (moved.evidence.length === 2) throw new Error('new head');
    });
    await expect(moved.start()).rejects.toThrow(/new head/);
    expect(moved.steps()).toEqual(['install', 'validate']);
  });
});

describe('local repair boundaries', async () => {
  const stale = 'Error: schemas/archive.schema.json is stale. Run pnpm schema and review the diff.';
  const migration = 'Error: Run pnpm migrate, then review changed files: data/library/manifest.json';

  it('does not execute suggestions in arbitrary logs or treat assertions as transient', () => {
    expect(failure('validate', stale + '\n[ELIFECYCLE] Command failed with exit code 1.')).toBe('schema');
    expect(failure('validate', migration)).toBe('migration');
    expect(failure('check', stale)).toBe('failed');
    expect(failure('validate', stale + '\n' + migration)).toBe('failed');
    expect(failure('validate', 'please run pnpm migrate')).toBe('failed');
    expect(failure('validate', 'Error: Unexpected files in generated directory')).toBe('failed');
    expect(failure('check', 'Error: ECONNRESET')).toBe('transient');
    expect(failure('check', 'AssertionError\nError: ECONNRESET')).toBe('failed');
    expect(failure('check', 'Error: unexpected failure\nError: ECONNRESET')).toBe('failed');
    expect(failure('check', 'Error: ECONNRESET\nEPERM')).toBe('denied');
  });

  it('only admits the tracked artifact names for the matching generator', () => {
    expect(allowedOutput('schemas/archive.schema.json', 'schema')).toBe(true);
    expect(allowedOutput('schemas/archive.schema.json', 'migration')).toBe(false);
    expect(allowedOutput('docs/migration-report.md', 'migration')).toBe(true);
    expect(allowedOutput('data/library/mapping.tsv', 'migration')).toBe(true);
    for (const path of ['info.md', 'LICENSE', 'tests/archive.test.ts', '.github/workflows/check.yml',
      'schemas/archive.ts', 'data/library/private.jsonl', 'data/library/../events.yaml']) {
      for (const kind of ['schema', 'migration'] as const) expect(allowedOutput(path, kind)).toBe(false);
    }
  });

  it('rejects incomplete, unbounded and hosted requests before touching a checkout', async () => {
    const head = 'b'.repeat(40);
    await expect(localRepair(['HEAD', 'both'])).rejects.toThrow(/full-HEAD-sha/);
    await expect(localRepair([head, 'other'])).rejects.toThrow(/full-HEAD-sha/);
    await expect(localRepair([head, 'both', '--force'])).rejects.toThrow(/full-HEAD-sha/);
    vi.stubEnv('GITHUB_ACTIONS', 'true');
    try {
      await expect(localRepair([head, 'both'])).rejects.toThrow(/local invocation only/);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('bounds a real subprocess and discards its private output', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'material-step-'));
    try {
      const runner = join(dir, 'trial.cjs');
      writeFileSync(runner, `
        if (process.argv[2] === 'validate') {
          console.error('private input');
          console.error('Error: schemas/archive.schema.json is stale. Run pnpm schema and review the diff.');
          process.exitCode = 1;
        } else {
          setTimeout(() => {}, 30000);
        }
      `);
      await expect(runStep(runner, dir, 'validate', 5000)).resolves.toBe('schema');
      await expect(runStep(runner, dir, 'check', 250)).resolves.toBe('timeout');
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
  }, 12000);
});
