import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { queue, recentCount, usedBudget, weeklyDecision } from '../tools/workflow/maintenance';
import { pullPages, runPages } from '../tools/workflow/pagination';
import { weekly } from '../tools/workflow/retrospective';

const now = Date.parse('2026-12-31T10:06:00Z');
const week = 7 * 86400000;
const iso = (ms: number) => new Date(ms).toISOString();
const params = (path: string) => new URL(path, 'https://example.invalid/').searchParams;
const page = (path: string) => Number(params(path).get('page'));
const bot = 373065434;

function pulls(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    number: count - i, created_at: iso(now - i * 1000), user: { id: 1 },
    state: 'open', base: { ref: 'main' }, head: { repo: { full_name: 'retroSoC/material' }, ref: 'topic' },
  }));
}
function slice<T>(rows: T[], path: string) {
  expect(params(path).get('per_page')).toBe('100');
  return rows.slice((page(path) - 1) * 100, page(path) * 100);
}

function events(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1, created_at: iso(now - i * 1000), path: '.github/workflows/check.yml',
    run_started_at: iso(now - i * 1000), updated_at: iso(now - i * 1000),
    display_title: 'Material writer - probe', run_attempt: 1, status: 'completed', conclusion: 'success',
  }));
}

function history(rows: ReturnType<typeof events>, capped = false) {
  return (path: string) => {
    const [from, to] = params(path).get('created')!.split('..').map(Date.parse);
    const matches = rows.filter(r => Date.parse(r.created_at) >= from && Date.parse(r.created_at) <= to);
    expect(page(path)).toBeLessThanOrEqual(10);
    return { total_count: capped ? Math.min(matches.length, 1000) : matches.length,
      workflow_runs: slice(matches.slice(0, 1000), path) };
  };
}

describe('maintenance evidence beyond the first page', () => {
  it.each([0, 99, 100, 101, 120, 200])('reconciles %i PRs, including exact full pages', count => {
    const rows = pulls(count);
    const calls: number[] = [];
    expect(recentCount(now, path => {
      calls.push(page(path));
      return slice(rows, path);
    })).toBe(0);
    expect(calls).toContain(Math.floor(count / 100) + 1);
  });

  it('counts closed bot proposals at the inclusive boundary and stops after crossing it', () => {
    const rows = pulls(300);
    for (const [i, stamp] of [[100, now - week], [101, now - week - 1000]]) {
      rows[i].created_at = iso(stamp);
      rows[i].user.id = bot;
      rows[i].state = 'closed';
    }
    for (let i = 102; i < rows.length; i++) rows[i].created_at = iso(now - week - i * 1000);
    const recent = recentCount(now, path => {
      expect(page(path)).toBeLessThanOrEqual(2);
      expect(params(path).get('state')).toBe('all');
      return slice(rows, path);
    });
    expect(recent).toBe(1);
    expect(weeklyDecision({ baseline: true, recent, drift: true, budget: 1, failure: false,
      pending: 0, duplicate: false })).toBe('budget');
  });

  it('includes later competing work, ignores forks, and blocks malformed evidence', () => {
    const rows = pulls(120);
    for (const i of [1, 101, 118]) rows[i].head.ref = 'dev/agent-test';
    rows[1].head.repo.full_name = 'other/material';
    expect(queue(path => slice(rows, path)).map(p => p.number)).toEqual([19, 2]);
    expect(() => pullPages('state=all', 0, () => rows.slice(0, 100))).toThrow();
    rows[101].created_at = 'invalid';
    expect(() => recentCount(now, path => slice(rows, path))).toThrow();
    expect(() => recentCount(now, path => {
      if (page(path) > 1) throw new Error('unavailable');
      return slice(rows, path);
    })).toThrow('unavailable');
  });

  it('stops if a closure shifts the last queued task across the page boundary', () => {
    const rows = pulls(101);
    rows[100].head.ref = 'dev/agent-tail';
    let calls = 0;
    expect(() => queue(path => {
      if (++calls === 2) rows.shift();
      return slice(rows, path);
    })).toThrow('Queue changed');
    rows[99].head.repo.full_name = '';
    expect(() => queue(path => slice(rows, path))).toThrow('Invalid queue');
  });

  it('keeps the failed-write budget and the dispatch ceiling across pages', () => {
    const rows = events(120);
    rows[101].display_title = 'Material writer - maintain';
    const get = (path: string) => {
      if (!path.includes('/jobs?')) return history(rows)(path);
      expect(path).toContain('/102/attempts/1/jobs');
      return { total_count: 1, jobs: [{ name: 'maintenance', steps: [
        { name: 'Reserve a unique branch and publish verified inventory', conclusion: 'failure' },
      ] }] };
    };
    expect(usedBudget(now, 1, get)).toBe(true);
    expect(() => usedBudget(now, 1, path => path.includes('/jobs?')
      ? { total_count: 0, jobs: [] } : get(path))).toThrow('Missing maintenance job');
    expect(usedBudget(now, 102, get)).toBe(false);
    for (const r of rows.slice(-13)) r.display_title = 'Material writer - maintain';
    expect(() => usedBudget(now, 1, get)).toThrow('Excessive dispatches');
  });
});

describe('bounded Actions history', () => {
  it.each([0, 100, 501, 847, 999, 1000, 1031, 2240])('collects all %i runs across UTC boundaries', count => {
    const rows = events(count);
    const from = now - 14 * 86400000;
    for (const capped of [false, true]) {
      const data = runPages<typeof rows[number]>('actions/runs', from, now, history(rows, capped));
      expect(data.map(r => r.id).sort((a, b) => a - b)).toEqual(rows.map(r => r.id));
      expect(weekly(data, now, false, 1).rows[0].current.runs).toBe(Math.max(0, count - 1));
    }
  });

  it('counts each boundary once, including deployment and governance workflows', () => {
    const rows = events(1001);
    rows[0].path = '.github/workflows/pages.yml';
    rows[1].path = '.github/workflows/material-delivery.yml';
    rows[1].created_at = iso(now - week);
    rows[2].created_at = iso(now - 2 * week);
    const result = weekly(runPages('actions/runs', now - 2 * week, now, history(rows)), now, false);
    expect(result.rows.find(r => r.name === 'pages')!.current.runs).toBe(1);
    expect(result.rows.find(r => r.name === 'material-delivery')!.previous.runs).toBe(1);
    expect(result.rows.reduce((total, r) => total + r.current.runs + r.previous.runs, 0)).toBe(1000);
    const other = weekly([{ ...rows[0], path: '' }, { ...rows[3], path: 'new.yml' }], now, false);
    expect(other.truncated).toBe(true);
    expect(other.rows.find(r => r.name === 'other')!.current.runs).toBe(2);
  });

  it('rejects holes, duplicates, moving totals, out-of-window data and unsplittable seconds', () => {
    const rows = events(101);
    for (const tail of [[], [rows[0]], [{ ...rows[100], created_at: iso(now + 1000) }]]) {
      expect(() => runPages('actions/runs', 0, now, path => ({
        total_count: 101, workflow_runs: page(path) === 1 ? rows.slice(0, 100) : tail,
      }))).toThrow();
    }
    expect(() => runPages('actions/runs', 0, now, path => ({
      total_count: page(path) === 1 ? 101 : 100, workflow_runs: slice(rows, path),
    }))).toThrow();
    expect(() => runPages('actions/runs', now, now, () => ({
      total_count: 1000, workflow_runs: [],
    }))).toThrow();
  });

  it('ships the dependency in all three trusted sparse checkouts', () => {
    for (const [file, id] of [['inspect', 'collect'], ['material-writer', 'maintenance'], ['material-merge', 'merge']]) {
      const workflow = parse(readFileSync('.github/workflows/' + file + '.yml', 'utf8'));
      expect(workflow.jobs[id].steps[0].with['sparse-checkout']).toContain('/tools/workflow/pagination.ts');
    }
  });
});
