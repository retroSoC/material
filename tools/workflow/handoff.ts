// Local rehearsal only. The caller supplies simulated authority and branch
// observations. No remote credential, branch update or merge is involved.
import { mkdir, mkdtemp, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { identifier } from './metrics';

const revision = z.string().regex(/^[a-f0-9]{40}$/);
export const handoffScope = z.strictObject({
  repository: z.literal('retroSoC/material'),
  task: identifier,
  branch: z.string().regex(/^dev\/[a-z0-9][a-z0-9-]{0,62}$/),
  base: revision,
  head: revision,
});
const ticket = handoffScope.extend({
  assignee: identifier,
  expiresAt: z.int().positive(),
});
const observation = handoffScope.extend({
  ownerReleased: z.boolean(),
  clean: z.boolean(),
  publishedHead: revision,
  attemptsLeft: z.int().nonnegative(),
  revoked: z.boolean(),
});
type Ticket = z.infer<typeof ticket>;
export type Observation = z.infer<typeof observation>;

function check(grant: Ticket, actor: string, state: Observation, now: number) {
  const current = observation.parse(state);
  if (current.revoked || grant.assignee !== actor) throw new Error('Identity or authorization changed.');
  if (!Number.isSafeInteger(now) || now >= grant.expiresAt) throw new Error('Handoff expired.');
  if (!current.attemptsLeft) throw new Error('Repair budget exhausted.');
  if (!current.clean || !current.ownerReleased) throw new Error('Local owner has not released clean work.');
  if (grant.task !== current.task || grant.branch !== current.branch) throw new Error('Outside task branch.');
  if (current.head !== current.publishedHead || grant.head !== current.head || grant.base !== current.base) {
    throw new Error('Recheck base, local head and published head.');
  }
}

// A single disposable directory represents one branch in a local exercise.
// Exclusive creation arbitrates concurrent claimants. Never automatically
// reassign a stale claim or treat a successful rehearsal as a write grant.
export async function localHandoff(input: Ticket, observe: () => Observation, clock = Date.now) {
  const grant = ticket.parse(input);
  const directory = await mkdtemp(join(tmpdir(), 'material-handoff-'));
  const claim = join(directory, 'claimed');
  const pending = new Set<Promise<void>>();
  let closing: Promise<void> | undefined;
  let claimed = false;

  return {
    async claim(actor: string) {
      if (closing) throw new Error('Exercise closed.');
      check(grant, actor, observe(), clock());
      const reservation = mkdir(claim);
      pending.add(reservation);
      try {
        await reservation;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Error('Already claimed.');
        throw error;
      } finally {
        pending.delete(reservation);
      }
      claimed = true;
      let invalidated = false;
      const recheck = () => {
        if (closing) throw new Error('Exercise closed.');
        if (invalidated) throw new Error('Request a new handoff.');
        try {
          check(grant, actor, observe(), clock());
        } catch (error) {
          invalidated = true;
          throw error;
        }
        return { task: grant.task, head: grant.head, mode: 'local-rehearsal', canWrite: false } as const;
      };
      recheck();
      return recheck;
    },
    close() {
      closing ??= (async () => {
        await Promise.allSettled(pending);
        if (claimed) await rmdir(claim);
        await rmdir(directory);
      })();
      return closing;
    },
  };
}
