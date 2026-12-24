import { afterEach, describe, expect, it } from 'vitest';
import { localHandoff, type Observation } from '../tools/workflow/handoff';

const base = '1'.repeat(40);
const head = '2'.repeat(40);
const other = '3'.repeat(40);
const scope = { repository: 'retroSoC/material', task: 'base-check', branch: 'dev/base-check', base, head } as const;
const ticket = { ...scope, assignee: 'review-worker', expiresAt: 200 };
const initial = {
  ...scope, clean: true, ownerReleased: true, publishedHead: head, revoked: false, attemptsLeft: 2,
};

describe('local handoff rehearsal without remote write access', () => {
  const exercises: Awaited<ReturnType<typeof localHandoff>>[] = [];
  afterEach(async () => {
    for (const exercise of exercises.splice(0)) await exercise.close();
  });

  async function start() {
    const state: Observation = { ...initial };
    const clock = { now: 100 };
    const session = await localHandoff(ticket, () => state, () => clock.now);
    exercises.push(session);
    return { session, state, clock };
  }

  it('gives exactly one local reservation to concurrent workers without enabling writes', async () => {
    const { session } = await start();
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => session.claim(ticket.assignee)));
    const accepted = results.filter(result => result.status === 'fulfilled');
    expect(accepted).toHaveLength(1);
    expect(accepted[0].value()).toEqual({ task: scope.task, head, mode: 'local-rehearsal', canWrite: false });
    const denied = results.filter(result => result.status === 'rejected');
    expect(denied).toHaveLength(7);
    for (const result of denied) expect(result.reason.message).toBe('Already claimed.');
  });

  it('requires explicit release of clean, published work by the original owner', async () => {
    const { session, state } = await start();
    state.ownerReleased = false;
    await expect(session.claim(ticket.assignee)).rejects.toThrow(/owner/);
    state.ownerReleased = true;
    state.clean = false;
    await expect(session.claim(ticket.assignee)).rejects.toThrow(/clean/);
    state.clean = true;
    state.publishedHead = other;
    await expect(session.claim(ticket.assignee)).rejects.toThrow(/published/);
    state.publishedHead = head;
    await expect(session.claim('different-worker')).rejects.toThrow(/Identity/);
    await expect(session.claim(ticket.assignee)).resolves.toBeTypeOf('function');
  });

  it.each([
    ['main', { branch: 'main' }],
    ['local work resumed', { ownerReleased: false }],
    ['uncommitted edits', { clean: false }],
    ['another branch', { branch: 'dev/other' }],
    ['another repository', { repository: 'other/project' }],
    ['another task', { task: 'another-task' }],
    ['changed base', { base: other }],
    ['new head', { head: other, publishedHead: other }],
    ['revoked identity', { revoked: true }],
    ['expired budget', { attemptsLeft: 0 }],
    ['missing evidence', { publishedHead: undefined }],
    ['untrusted extra instructions', { authorize: true }],
  ] as const)('rejects %s before and after a claim', async (_, change) => {
    const { session, state } = await start();
    const recheck = await session.claim(ticket.assignee);
    Object.assign(state, change);
    expect(() => recheck()).toThrow();
    const next = await start();
    Object.assign(next.state, change);
    await expect(next.session.claim(ticket.assignee)).rejects.toThrow();
  });

  it('expires at the deadline and never promotes a late retry', async () => {
    const { session, clock } = await start();
    const recheck = await session.claim(ticket.assignee);
    clock.now = ticket.expiresAt;
    expect(() => recheck()).toThrow(/expired/);
    await expect(session.claim(ticket.assignee)).rejects.toThrow(/expired/);
  });

  it('cannot revive an invalidated claim by resetting the observation', async () => {
    const { session, state } = await start();
    const recheck = await session.claim(ticket.assignee);
    state.revoked = true;
    expect(recheck).toThrow(/authorization/);
    state.revoked = false;
    expect(recheck).toThrow(/new handoff/);
  });

  it('waits for an in-flight claim during shutdown and closes only once', async () => {
    const { session } = await start();
    const pending = session.claim(ticket.assignee);
    const closed = session.close();
    await expect(pending).rejects.toThrow(/closed/);
    await closed;
    await session.close();
    await expect(session.claim(ticket.assignee)).rejects.toThrow(/closed/);
  });
});
